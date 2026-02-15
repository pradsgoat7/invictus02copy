import { Router } from "express";
import { getComponents, getPcbCatalog, mapComponentToPcb } from "../controllers/component.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", authMiddleware, getComponents);
router.get("/pcbs", authMiddleware, getPcbCatalog);
router.post("/bom-map", authMiddleware, mapComponentToPcb);

export default router;
