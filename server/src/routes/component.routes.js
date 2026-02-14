import { Router } from "express";
import { getComponents } from "../controllers/component.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", authMiddleware, getComponents);

export default router;
