import * as productionService from "../services/production.service.js";
import { asyncHandler } from "../utils/validator.js";

export const createProduction = asyncHandler(async (req, res) => {
  const result = await productionService.recordProduction(req.body, req.user.id);
  res.status(201).json(result);
});

export const getProduction = asyncHandler(async (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 100;
  const offset = req.query.offset ? Number(req.query.offset) : 0;
  const data = await productionService.listProduction({ limit, offset });
  res.status(200).json({ data });
});
