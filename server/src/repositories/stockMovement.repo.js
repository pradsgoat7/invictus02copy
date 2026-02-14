import pool from "../config/db.js";

export const createMovement = async (
  {
    componentId,
    quantityChange,
    balanceAfter,
    movementType,
    reason,
    referenceType = null,
    referenceId = null,
    createdBy = null
  },
  client = pool
) => {
  const query = `
    INSERT INTO stock_movements (
      component_id,
      quantity_change,
      balance_after,
      movement_type,
      reason,
      reference_type,
      reference_id,
      created_by
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING id, component_id, quantity_change, balance_after, movement_type, reason, created_at
  `;

  const params = [componentId, quantityChange, balanceAfter, movementType, reason, referenceType, referenceId, createdBy];
  const { rows } = await client.query(query, params);
  return rows[0];
};
