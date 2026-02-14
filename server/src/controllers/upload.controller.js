import * as excelService from "../services/excel.service.js";
import { AppError, asyncHandler } from "../utils/validator.js";

export const uploadBajaj = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("File is required", 400);
  }

  const result = await excelService.processBajajFile(req.file.path);
  res.status(200).json({ message: "Bajaj file processed", ...result });
});

export const uploadAtomberg = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("File is required", 400);
  }

  const result = await excelService.processAtombergFile(req.file.path, req.user.id);
  res.status(200).json({ message: "Atomberg file processed", ...result });
});
