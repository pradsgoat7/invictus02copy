import { withTransaction } from "../config/db.js";
import * as componentRepo from "../repositories/component.repo.js";
import * as inventoryRepo from "../repositories/inventory.repo.js";
import * as stockMovementRepo from "../repositories/stockMovement.repo.js";
import { checkAndSyncLowStockAlert } from "./threshold.service.js";
import { validateInventoryAdjustmentInput } from "../models/component.model.js";
import { AppError } from "../utils/validator.js";
import { movementTypes } from "../models/stockMovement.model.js";

export const getInventory = async () => inventoryRepo.getInventorySnapshot();

export const getLowStock = async () => inventoryRepo.getLowStockReport();

export const getStockMovements = async ({ limit, offset } = {}) =>
  inventoryRepo.listStockMovements({ limit, offset });

export const manualStockUpdate = async (payload, userId) => {
  const { componentId, quantityChange, reason } = validateInventoryAdjustmentInput(payload);

  return withTransaction(async (client) => {
    const locked = await componentRepo.lockByIds([componentId], client);
    if (locked.length === 0) {
      throw new AppError("Component not found", 404);
    }

    const component = locked[0];
    const newStock = Number(component.current_stock) + Number(quantityChange);
    if (newStock < 0) {
      throw new AppError("Stock cannot be negative", 409);
    }

    const updated = await componentRepo.updateStock(componentId, newStock, client);

    await stockMovementRepo.createMovement(
      {
        componentId,
        quantityChange,
        balanceAfter: newStock,
        movementType: movementTypes.MANUAL_ADJUSTMENT,
        reason,
        referenceType: "manual",
        createdBy: userId
      },
      client
    );

    await checkAndSyncLowStockAlert(componentId, client);
    return updated;
  });
};
