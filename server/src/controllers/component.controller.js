import * as componentService from "../services/component.service.js";
import { asyncHandler } from "../utils/validator.js";

export const getComponents = asyncHandler(async (_req, res) => {
  const components = await componentService.getComponents();
  res.status(200).json({ data: components });
});
