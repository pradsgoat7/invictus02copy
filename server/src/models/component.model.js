import { AppError, requireFields, toFiniteNumber } from "../utils/validator.js";
import { normalizePartCode } from "./pcb.model.js";

export const validateInventoryAdjustmentInput = (payload) => {
  requireFields(payload, ["componentName", "quantityChange", "reason"]);

  const componentName = String(payload.componentName || "").trim();
  if (!componentName) {
    throw new AppError("componentName is required", 400);
  }

  const quantityChange = toFiniteNumber(payload.quantityChange, "quantityChange");
  const reason = String(payload.reason).trim();

  if (!reason) {
    throw new AppError("reason is required", 400);
  }

  return { componentName, quantityChange, reason };
};

export const normalizePlanningFields = (monthlyRequired, reorderThreshold) => ({
  monthlyRequired: toFiniteNumber(monthlyRequired ?? 0, "monthlyRequired"),
  reorderThreshold: toFiniteNumber(reorderThreshold ?? 20, "reorderThreshold")
});

export const validatePcbComponentMappingInput = (payload) => {
  requireFields(payload, ["partCode", "componentName", "quantityRequired", "monthlyRequired", "currentStock"]);

  const partCode = normalizePartCode(payload.partCode);
  const componentName = String(payload.componentName || "").trim();
  const componentDescription = String(payload.componentDescription || "").trim();
  const quantityRequired = toFiniteNumber(payload.quantityRequired, "quantityRequired");
  const monthlyRequired = toFiniteNumber(payload.monthlyRequired, "monthlyRequired");
  const currentStock = toFiniteNumber(payload.currentStock, "currentStock");

  if (!componentName) {
    throw new AppError("componentName is required", 400);
  }

  if (quantityRequired <= 0) {
    throw new AppError("quantityRequired must be greater than 0", 400);
  }

  if (monthlyRequired < 0) {
    throw new AppError("monthlyRequired must be 0 or greater", 400);
  }

  if (currentStock < 0) {
    throw new AppError("currentStock must be 0 or greater", 400);
  }

  return { partCode, componentName, componentDescription, quantityRequired, monthlyRequired, currentStock };
};
