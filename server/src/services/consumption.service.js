import { withTransaction } from "../config/db.js";
import * as pcbRepo from "../repositories/pcb.repo.js";
import * as componentRepo from "../repositories/component.repo.js";
import * as productionRepo from "../repositories/production.repo.js";
import * as stockMovementRepo from "../repositories/stockMovement.repo.js";
import { checkAndSyncLowStockAlert } from "./threshold.service.js";
import { AppError, toPositiveInt } from "../utils/validator.js";
import { movementTypes } from "../models/stockMovement.model.js";

export const processProduction = async (pcbId, quantity, { createdBy = null, source = "MANUAL" } = {}) => {
  const safeQuantity = toPositiveInt(quantity, "quantity");

  return withTransaction(async (client) => {
    const pcb = await pcbRepo.findById(pcbId, client);
    if (!pcb) {
      throw new AppError("PCB not found", 404);
    }

    const bomRows = await pcbRepo.getPcbComponentsForUpdate(pcbId, client);
    if (bomRows.length === 0) {
      throw new AppError(`No BOM configured for PCB ${pcb.part_code}`, 400);
    }

    const requiredByComponent = bomRows.map((row) => {
      const required = Number(row.quantity_required) * safeQuantity;
      return {
        componentId: row.component_id,
        componentName: row.component_name,
        required,
        newStock: Number(row.current_stock) - required
      };
    });

    const insufficient = requiredByComponent.filter((item) => item.newStock < 0);
    if (insufficient.length > 0) {
      throw new AppError("Insufficient stock for production", 409, { insufficient });
    }

    const productionLog = await productionRepo.createLog({ pcbId, quantity: safeQuantity, source, createdBy }, client);
    const consumption = [];

    for (const item of requiredByComponent) {
      await componentRepo.updateStock(item.componentId, item.newStock, client);

      await stockMovementRepo.createMovement(
        {
          componentId: item.componentId,
          quantityChange: -item.required,
          balanceAfter: item.newStock,
          movementType: movementTypes.PRODUCTION_CONSUMPTION,
          reason: `Consumed for PCB ${pcb.part_code} production`,
          referenceType: "production_logs",
          referenceId: productionLog.id,
          createdBy
        },
        client
      );

      await checkAndSyncLowStockAlert(item.componentId, client);

      consumption.push({
        componentId: item.componentId,
        componentName: item.componentName,
        consumed: item.required,
        balance: item.newStock
      });
    }

    return { production: productionLog, partCode: pcb.part_code, quantity: safeQuantity, consumption };
  });
};
