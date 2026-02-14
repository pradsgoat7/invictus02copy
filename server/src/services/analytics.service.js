import * as inventoryRepo from "../repositories/inventory.repo.js";
import * as productionService from "./production.service.js";

export const getConsumptionSummary = async () => inventoryRepo.getConsumptionSummary();

export const getTopConsumedComponents = async (limit = 10) =>
  inventoryRepo.getTopConsumed(limit);

export const getProductionSummary = async () => productionService.getProductionSummary();

export const getLowStockReport = async () => inventoryRepo.getLowStockReport();
