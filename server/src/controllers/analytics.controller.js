import * as analyticsService from "../services/analytics.service.js";
import { asyncHandler } from "../utils/validator.js";

export const getConsumptionSummary = asyncHandler(async (_req, res) => {
  const data = await analyticsService.getConsumptionSummary();
  res.status(200).json({ data });
});

export const getTopComponents = asyncHandler(async (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 10;
  const data = await analyticsService.getTopConsumedComponents(limit);
  res.status(200).json({ data });
});

export const getProductionSummary = asyncHandler(async (_req, res) => {
  const data = await analyticsService.getProductionSummary();
  res.status(200).json({ data });
});

export const getLowStockReport = asyncHandler(async (_req, res) => {
  const data = await analyticsService.getLowStockReport();
  res.status(200).json({ data });
});
