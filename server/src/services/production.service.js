import * as pcbRepo from "../repositories/pcb.repo.js";
import * as productionRepo from "../repositories/production.repo.js";
import { processProduction } from "./consumption.service.js";
import { validateProductionInput } from "../models/production.model.js";
import { AppError } from "../utils/validator.js";

export const recordProduction = async (payload, userId) => {
  const { partCode, quantity } = validateProductionInput(payload);

  const pcb = await pcbRepo.findByPartCode(partCode);
  if (!pcb) {
    throw new AppError(`PCB part code not found: ${partCode}`, 404);
  }

  return processProduction(pcb.id, quantity, { createdBy: userId, source: "MANUAL" });
};

export const listProduction = async ({ limit, offset } = {}) =>
  productionRepo.listLogs({ limit, offset });

export const getProductionSummary = async () => productionRepo.getProductionSummary();
