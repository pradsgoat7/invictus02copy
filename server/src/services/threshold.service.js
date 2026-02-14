import * as componentRepo from "../repositories/component.repo.js";
import * as inventoryRepo from "../repositories/inventory.repo.js";

export const checkAndSyncLowStockAlert = async (componentId, client) => {
  const component = await componentRepo.findById(componentId, client);
  if (!component) {
    return null;
  }

  const thresholdStock = Number(component.monthly_required) * Number(component.reorder_threshold) / 100;
  const isLow = Number(component.current_stock) < thresholdStock;

  if (isLow) {
    const message = `${component.name} is below reorder threshold`;
    return inventoryRepo.createProcurementAlert(
      { componentId, message, triggeredStock: component.current_stock, thresholdStock },
      client
    );
  }

  await inventoryRepo.resolveOpenAlerts(componentId, client);
  return null;
};
