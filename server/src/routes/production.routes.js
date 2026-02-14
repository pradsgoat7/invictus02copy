import { Router } from "express";
import { createProduction, getProduction } from "../controllers/production.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", authMiddleware, createProduction);
router.get("/", authMiddleware, getProduction);

export default router;
