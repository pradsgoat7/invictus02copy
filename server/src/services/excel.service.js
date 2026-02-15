import fs from "fs/promises";
import { withTransaction } from "../config/db.js";
import { parseExcelFile, parseExcelFileAsMatrix, pickColumn } from "../utils/excelParser.js";
import * as componentRepo from "../repositories/component.repo.js";
import * as pcbRepo from "../repositories/pcb.repo.js";
import { processProduction } from "./consumption.service.js";
import { AppError, toFiniteNumber, toPositiveInt } from "../utils/validator.js";
import { normalizePartCode } from "../models/pcb.model.js";

const DEMO_COMPONENT_STOCK = 5000;
const ASSUMED_MONTHLY_PCB_PRODUCTION = 1000;

const cleanupUpload = async (filePath) => {
  if (!filePath) {
    return;
  }
  try {
    await fs.unlink(filePath);
  } catch {
    // Ignore cleanup errors.
  }
};

const normalizeHeader = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const findHeaderIndex = (normalizedHeader, candidates) =>
  normalizedHeader.findIndex((value) => candidates.includes(value));

export const processBajajFile = async (filePath) => {
  try {
    const matrix = parseExcelFileAsMatrix(filePath);
    if (matrix.length === 0) {
      throw new AppError("Bajaj file is empty", 400);
    }

    const header = matrix[0] || [];
    const normalizedHeader = header.map(normalizeHeader);

    // Deterministic left-table mapping for mixed Bajaj sheets:
    // Spare Part | Component | Count (BOM count) ... [other summary columns]
    const sparePartIdx = findHeaderIndex(normalizedHeader, ["sparepart", "sparepartcode", "sparepar"]);
    const componentIdx = findHeaderIndex(normalizedHeader, ["component", "compone", "componentname"]);
    const partCodeIndices = normalizedHeader
      .map((value, idx) => ({ value, idx }))
      .filter((item) => item.value === "partcode")
      .map((item) => item.idx);
    const countIndices = normalizedHeader
      .map((value, idx) => ({ value, idx }))
      .filter((item) => item.value === "count")
      .map((item) => item.idx);

    const firstPartCodeIdx = partCodeIndices.length > 0 ? partCodeIndices[0] : -1;
    const summaryPartCodeIdx = partCodeIndices.length > 1 ? partCodeIndices[partCodeIndices.length - 1] : -1;
    const summaryCountIdx = countIndices.find((idx) => idx > summaryPartCodeIdx);
    const descriptionCandidates = normalizedHeader
      .map((value, idx) => ({ value, idx }))
      .filter((item) => item.value === "description" || item.value === "descriptio")
      .map((item) => item.idx);
    const leftCountIdx = normalizedHeader.findIndex(
      (value, idx) => value === "count" && idx > componentIdx && (firstPartCodeIdx === -1 || idx < firstPartCodeIdx)
    );
    const descriptionIdx = descriptionCandidates.find(
      (idx) => idx > componentIdx && (leftCountIdx === -1 || idx < leftCountIdx)
    );

    const hasDeterministicColumns =
      sparePartIdx !== -1 && componentIdx !== -1 && leftCountIdx !== -1;

    return withTransaction(async (client) => {
      let processedRows = 0;

      if (hasDeterministicColumns) {
        const producedByPartCode = new Map();

        // Build production totals from right-side summary table: Part Code | Count.
        if (summaryPartCodeIdx !== -1 && summaryCountIdx !== undefined) {
          for (let rowIndex = 1; rowIndex < matrix.length; rowIndex += 1) {
            const row = matrix[rowIndex] || [];
            const rawSummaryPartCode = row[summaryPartCodeIdx];
            const rawSummaryCount = row[summaryCountIdx];

            if (!rawSummaryPartCode || rawSummaryCount === null || rawSummaryCount === "") {
              continue;
            }

            const partCode = normalizePartCode(rawSummaryPartCode);
            if (/^grand\s*total$/i.test(partCode)) {
              continue;
            }

            const produced = Number(
              typeof rawSummaryCount === "string" ? rawSummaryCount.replace(/,/g, "").trim() : rawSummaryCount
            );
            if (Number.isFinite(produced) && produced > 0) {
              producedByPartCode.set(partCode, produced);
            }
          }
        }

        for (let rowIndex = 1; rowIndex < matrix.length; rowIndex += 1) {
          const row = matrix[rowIndex] || [];
          const rawPartCode = row[sparePartIdx];
          const rawComponentName = row[componentIdx];
          const rawDescription = descriptionIdx !== undefined ? row[descriptionIdx] : null;
          const rawCount = row[leftCountIdx];

          if (!rawPartCode || !rawComponentName || rawCount === null || rawCount === "") {
            continue;
          }

          const partCode = normalizePartCode(rawPartCode);
          const componentName = String(rawComponentName).trim();
          const description =
            rawDescription && String(rawDescription).trim().toUpperCase() !== "N/A"
              ? String(rawDescription).trim()
              : null;
          const aggregateComponentUsage = toFiniteNumber(rawCount, "Count");
          const produced = producedByPartCode.get(partCode);
          const estimatedRatio = produced && produced > 0
            ? aggregateComponentUsage / produced
            : aggregateComponentUsage;
          const quantityRequired = aggregateComponentUsage > 0
            ? Math.max(1, Math.round(estimatedRatio))
            : 0;

          if (quantityRequired <= 0) {
            continue;
          }

          const computedMonthlyRequired = quantityRequired * ASSUMED_MONTHLY_PCB_PRODUCTION;

          const component = await componentRepo.upsertByName(
            {
              name: componentName,
              partNumber: partCode,
              description,
              monthlyRequired: computedMonthlyRequired,
              reorderThreshold: 20
            },
            client
          );
          if (Number(component.current_stock) <= 0) {
            await componentRepo.updateStock(component.id, DEMO_COMPONENT_STOCK, client);
          }
          const pcb = await pcbRepo.getOrCreateByPartCode(partCode, client);

          await pcbRepo.upsertPcbComponent(
            { pcbId: pcb.id, componentId: component.id, quantityRequired },
            client
          );

          processedRows += 1;
        }
      } else {
        // Fallback for already-cleaned Bajaj files.
        const rows = parseExcelFile(filePath);
        for (const row of rows) {
          const rawPartCode =
            pickColumn(row, ["Spare Part", "Spare Part Code", "SparePar", "Spare Par"]) ??
            pickColumn(row, ["Part Code", "part_code", "PartCode"]);
          const rawComponentName = pickColumn(row, [
            "Component",
            "component",
            "Component Name",
            "Compone"
          ]);
          const rawCount = pickColumn(row, ["Count", "count", "Quantity", "Qty"]);
          const rawDescription = pickColumn(row, ["Description", "description", "Descriptio"]);
          const rawThreshold = pickColumn(row, [
            "Reorder Threshold",
            "reorder_threshold",
            "Threshold"
          ]);

          if (!rawPartCode || !rawComponentName || rawCount === null) {
            continue;
          }

          const partCode = normalizePartCode(rawPartCode);
          const componentName = String(rawComponentName).trim();
          const description =
            rawDescription && String(rawDescription).trim().toUpperCase() !== "N/A"
              ? String(rawDescription).trim()
              : null;
          const quantityRequired = toFiniteNumber(rawCount, "Count");
          const monthlyRequired = quantityRequired * ASSUMED_MONTHLY_PCB_PRODUCTION;
          const reorderThreshold = toFiniteNumber(rawThreshold ?? 20, "Reorder Threshold");

          const component = await componentRepo.upsertByName(
            { name: componentName, partNumber: partCode, description, monthlyRequired, reorderThreshold },
            client
          );
          if (Number(component.current_stock) <= 0) {
            await componentRepo.updateStock(component.id, DEMO_COMPONENT_STOCK, client);
          }
          const pcb = await pcbRepo.getOrCreateByPartCode(partCode, client);

          await pcbRepo.upsertPcbComponent(
            { pcbId: pcb.id, componentId: component.id, quantityRequired },
            client
          );

          processedRows += 1;
        }
      }

      return { processedRows };
    });
  } finally {
    await cleanupUpload(filePath);
  }
};

export const processAtombergFile = async (filePath, userId = null) => {
  try {
    const rows = parseExcelFile(filePath);
    if (rows.length === 0) {
      throw new AppError("Atomberg file is empty", 400);
    }

    let processedRows = 0;
    const failures = [];

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const rawPartCode = pickColumn(row, [
        "Part Code",
        "part_code",
        "PartCode",
        "Row Labels",
        "RowLabels"
      ]);
      const rawOkCount = pickColumn(row, [
        "OK Count",
        "ok_count",
        "OKCount",
        "Sum of OK Count",
        "SumofOKCount"
      ]);

      if (!rawPartCode || rawOkCount === null || rawOkCount === "") {
        continue;
      }

      try {
        const partCode = normalizePartCode(rawPartCode);
        if (/^grand\s*total$/i.test(partCode)) {
          continue;
        }

        const normalizedOkCount =
          typeof rawOkCount === "string" ? rawOkCount.replace(/,/g, "").trim() : rawOkCount;
        const quantity = toPositiveInt(normalizedOkCount, "OK Count");

        const pcb = await pcbRepo.findByPartCode(partCode);
        if (!pcb) {
          throw new AppError(`PCB part code not found: ${partCode}`, 404);
        }

        await processProduction(pcb.id, quantity, { createdBy: userId, source: "IMPORT" });
        processedRows += 1;
      } catch (error) {
        failures.push({ row: index + 2, message: error.message });
      }
    }

    return { processedRows, failures };
  } finally {
    await cleanupUpload(filePath);
  }
};
