import pool from "../config/db.js";

export const getInventorySnapshot = async (client = pool) => {
  const query = `
    SELECT
      c.id,
      c.part_number,
      c.name,
      c.description,
      c.current_stock,
      c.monthly_required,
      c.reorder_threshold,
      (c.monthly_required * c.reorder_threshold / 100.0) AS threshold_stock,
      EXISTS (
        SELECT 1 FROM procurement_alerts pa
        WHERE pa.component_id = c.id AND pa.status = 'OPEN'
      ) AS has_open_alert
    FROM components c
    ORDER BY c.name ASC
  `;

  const { rows } = await client.query(query);
  return rows;
};

export const getLowStockReport = async (client = pool) => {
  const query = `
    SELECT
      c.id,
      c.part_number,
      c.name,
      c.description,
      c.current_stock,
      c.monthly_required,
      c.reorder_threshold,
      (c.monthly_required * c.reorder_threshold / 100.0) AS threshold_stock,
      pa.id AS open_alert_id,
      pa.created_at AS alert_created_at
    FROM components c
    LEFT JOIN procurement_alerts pa
      ON pa.component_id = c.id AND pa.status = 'OPEN'
    WHERE c.current_stock < (c.monthly_required * c.reorder_threshold / 100.0)
    ORDER BY c.current_stock ASC, c.name ASC
  `;

  const { rows } = await client.query(query);
  return rows;
};

export const createProcurementAlert = async ({ componentId, message, triggeredStock, thresholdStock }, client = pool) => {
  const query = `
    INSERT INTO procurement_alerts (component_id, status, message, triggered_stock, threshold_stock)
    VALUES ($1, 'OPEN', $2, $3, $4)
    ON CONFLICT (component_id, status)
    DO NOTHING
    RETURNING id, component_id, status, message, triggered_stock, threshold_stock, created_at
  `;

  const { rows } = await client.query(query, [componentId, message, triggeredStock, thresholdStock]);
  return rows[0] || null;
};

export const resolveOpenAlerts = async (componentId, client = pool) => {
  const query = `
    UPDATE procurement_alerts
    SET status = 'RESOLVED', resolved_at = NOW()
    WHERE component_id = $1 AND status = 'OPEN'
    RETURNING id
  `;

  const { rows } = await client.query(query, [componentId]);
  return rows;
};

export const getConsumptionSummary = async (client = pool) => {
  const query = `
    SELECT
      c.id AS component_id,
      c.name AS component_name,
      COALESCE(SUM(ABS(sm.quantity_change)), 0) AS consumed_quantity
    FROM components c
    LEFT JOIN stock_movements sm
      ON sm.component_id = c.id
      AND sm.movement_type = 'PRODUCTION_CONSUMPTION'
    GROUP BY c.id, c.name
    ORDER BY consumed_quantity DESC, c.name ASC
  `;

  const { rows } = await client.query(query);
  return rows;
};

export const getTopConsumed = async (limit = 10, client = pool) => {
  const query = `
    SELECT
      c.id AS component_id,
      c.name AS component_name,
      COALESCE(SUM(ABS(sm.quantity_change)), 0) AS consumed_quantity
    FROM components c
    INNER JOIN stock_movements sm
      ON sm.component_id = c.id
      AND sm.movement_type = 'PRODUCTION_CONSUMPTION'
    GROUP BY c.id, c.name
    ORDER BY consumed_quantity DESC, c.name ASC
    LIMIT $1
  `;

  const { rows } = await client.query(query, [limit]);
  return rows;
};

export const listStockMovements = async ({ limit = 200, offset = 0 } = {}, client = pool) => {
  const query = `
    SELECT
      sm.id,
      sm.component_id,
      c.name AS component_name,
      sm.quantity_change,
      sm.balance_after,
      sm.movement_type,
      sm.reason,
      sm.reference_type,
      sm.reference_id,
      sm.created_by,
      sm.created_at
    FROM stock_movements sm
    INNER JOIN components c ON c.id = sm.component_id
    ORDER BY sm.created_at DESC
    LIMIT $1 OFFSET $2
  `;

  const { rows } = await client.query(query, [limit, offset]);
  return rows;
};
