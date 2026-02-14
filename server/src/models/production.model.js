import { requireFields, toPositiveInt } from "../utils/validator.js";
import { normalizePartCode } from "./pcb.model.js";

export const validateProductionInput = (payload) => {
  requireFields(payload, ["partCode", "quantity"]);

  return {
    partCode: normalizePartCode(payload.partCode),
    quantity: toPositiveInt(payload.quantity, "quantity")
  };
};
