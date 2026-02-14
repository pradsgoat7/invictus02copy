import { Router } from "express";
import {
  getInventory,
  getLowStock,
  getMovements,
  updateInventory
} from "../controllers/inventory.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", authMiddleware, getInventory);
router.get("/low-stock", authMiddleware, getLowStock);
router.post("/update", authMiddleware, updateInventory);
router.get("/movements", authMiddleware, getMovements);

export default router;
