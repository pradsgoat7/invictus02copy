import fs from "fs/promises";
import { withTransaction } from "../config/db.js";
import { parseExcelFile, pickColumn } from "../utils/excelParser.js";
import * as componentRepo from "../repositories/component.repo.js";
import * as pcbRepo from "../repositories/pcb.repo.js";
import { processProduction } from "./consumption.service.js";
import { AppError, toPositiveInt, toFiniteNumber } from "../utils/validator.js";
import { normalizePartCode } from "../models/pcb.model.js";

const cleanupUpload = async (filePath) => {
  if (!filePath) {
    return;
  }
  try {
    await fs.unlink(filePath);
  } catch {
  }
};

export const processBajajFile = async (filePath) => {
  try {
    const rows = parseExcelFile(filePath);
    if (rows.length === 0) {
      throw new AppError("Bajaj file is empty", 400);
    }

    return withTransaction(async (client) => {
      let processedRows = 0;

      for (const row of rows) {
        const rawPartCode = pickColumn(row, ["Part Code", "part_code", "PartCode"]);
        const rawComponentName = pickColumn(row, ["Component", "component", "Component Name"]);
        const rawCount = pickColumn(row, ["Count", "count", "Quantity"]);
        const rawMonthlyRequired = pickColumn(row, ["Monthly Required", "monthly_required", "MonthlyRequired"]);
        const rawThreshold = pickColumn(row, ["Reorder Threshold", "reorder_threshold", "Threshold"]);

        if (!rawPartCode || !rawComponentName || rawCount === null) {
          continue;
        }

        const partCode = normalizePartCode(rawPartCode);
        const componentName = String(rawComponentName).trim();
        const quantityRequired = toFiniteNumber(rawCount, "Count");
        const monthlyRequired = toFiniteNumber(rawMonthlyRequired ?? 0, "Monthly Required");
        const reorderThreshold = toFiniteNumber(rawThreshold ?? 20, "Reorder Threshold");

        const component = await componentRepo.upsertByName({ name: componentName, monthlyRequired, reorderThreshold }, client);
        const pcb = await pcbRepo.getOrCreateByPartCode(partCode, client);

        await pcbRepo.upsertPcbComponent(
          { pcbId: pcb.id, componentId: component.id, quantityRequired },
          client
        );

        processedRows += 1;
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
        "Row Labels",
      ]);
      const rawOkCount = pickColumn(row, [,
        "Sum of OK Count",
      ]);

      if (!rawPartCode || rawOkCount === null) {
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
