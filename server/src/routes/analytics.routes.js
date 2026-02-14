import { Router } from "express";
import {
  getConsumptionSummary,
  getTopComponents,
  getProductionSummary,
  getLowStockReport
} from "../controllers/analytics.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/consumption", authMiddleware, getConsumptionSummary);
router.get("/top-components", authMiddleware, getTopComponents);
router.get("/production-summary", authMiddleware, getProductionSummary);
router.get("/low-stock", authMiddleware, getLowStockReport);

export default router;
