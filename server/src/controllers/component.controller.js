import * as componentService from "../services/component.service.js";
import { asyncHandler } from "../utils/validator.js";

export const getComponents = asyncHandler(async (_req, res) => {
  const components = await componentService.getComponents();
  res.status(200).json({ data: components });
});

export const getPcbCatalog = asyncHandler(async (_req, res) => {
  const catalog = await componentService.getPcbCatalog();
  res.status(200).json({ data: catalog });
});

export const mapComponentToPcb = asyncHandler(async (req, res) => {
  const result = await componentService.mapComponentToPcb(req.body);
  res.status(200).json(result);
});
