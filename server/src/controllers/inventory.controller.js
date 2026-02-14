import * as inventoryService from "../services/inventory.service.js";
import { asyncHandler } from "../utils/validator.js";

export const getInventory = asyncHandler(async (_req, res) => {
  const data = await inventoryService.getInventory();
  res.status(200).json({ data });
});

export const getLowStock = asyncHandler(async (_req, res) => {
  const data = await inventoryService.getLowStock();
  res.status(200).json({ data });
});

export const updateInventory = asyncHandler(async (req, res) => {
  const updated = await inventoryService.manualStockUpdate(req.body, req.user.id);
  res.status(200).json({ data: updated });
});

export const getMovements = asyncHandler(async (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 200;
  const offset = req.query.offset ? Number(req.query.offset) : 0;
  const data = await inventoryService.getStockMovements({ limit, offset });
  res.status(200).json({ data });
});
