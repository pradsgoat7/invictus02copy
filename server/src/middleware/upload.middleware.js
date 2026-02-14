import fs from "fs";
import path from "path";
import multer from "multer";
import env from "../config/env.js";

const uploadDir = path.resolve(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/\s+/g, "_")}`;
    cb(null, safeName);
  }
});

const fileFilter = (_req, file, cb) => {
  const allowedMimeTypes = [
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-excel.sheet.macroEnabled.12"
  ];
  const allowedExtensions = [".xls", ".xlsx", ".xlsm"];
  const originalName = (file.originalname || "").toLowerCase();
  const hasAllowedExtension = allowedExtensions.some((ext) => originalName.endsWith(ext));

  if (allowedMimeTypes.includes(file.mimetype) || hasAllowedExtension) {
    cb(null, true);
  } else {
    cb(new Error("Only Excel files are allowed (.xls, .xlsx, .xlsm)"));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: env.uploadMaxMb * 1024 * 1024 }
});

export default upload;
