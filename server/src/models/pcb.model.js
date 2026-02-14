import { AppError } from "../utils/validator.js";

export const normalizePartCode = (value) => {
  const partCode = String(value ?? "").trim();
  if (!partCode) {
    throw new AppError("partCode is required", 400);
  }
  return partCode;
};
