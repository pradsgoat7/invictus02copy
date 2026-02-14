import { Router } from "express";
import { uploadBajaj, uploadAtomberg } from "../controllers/upload.controller.js";
import upload from "../middleware/upload.middleware.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/bajaj", authMiddleware, upload.single("file"), uploadBajaj);
router.post("/atomberg", authMiddleware, upload.single("file"), uploadAtomberg);

export default router;
