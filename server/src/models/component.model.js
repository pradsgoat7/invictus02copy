import { AppError, requireFields, toFiniteNumber } from "../utils/validator.js";

export const validateInventoryAdjustmentInput = (payload) => {
  requireFields(payload, ["componentId", "quantityChange", "reason"]);

  const componentId = Number(payload.componentId);
  if (!Number.isInteger(componentId) || componentId <= 0) {
    throw new AppError("componentId must be a positive integer", 400);
  }

  const quantityChange = toFiniteNumber(payload.quantityChange, "quantityChange");
  const reason = String(payload.reason).trim();

  if (!reason) {
    throw new AppError("reason is required", 400);
  }

  return { componentId, quantityChange, reason };
};

export const normalizePlanningFields = (monthlyRequired, reorderThreshold) => ({
  monthlyRequired: toFiniteNumber(monthlyRequired ?? 0, "monthlyRequired"),
  reorderThreshold: toFiniteNumber(reorderThreshold ?? 20, "reorderThreshold")
});
