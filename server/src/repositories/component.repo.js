import pool from "../config/db.js";

export const findAll = async (client = pool) => {
  const query = `
    SELECT id, name, current_stock, monthly_required, reorder_threshold, created_at
    FROM components
    ORDER BY name ASC
  `;
  const { rows } = await client.query(query);
  return rows;
};

export const findById = async (componentId, client = pool) => {
  const query = `
    SELECT id, name, current_stock, monthly_required, reorder_threshold
    FROM components
    WHERE id = $1
  `;
  const { rows } = await client.query(query, [componentId]);
  return rows[0] || null;
};

export const findByName = async (name, client = pool) => {
  const query = `
    SELECT id, name, current_stock, monthly_required, reorder_threshold
    FROM components
    WHERE name = $1
  `;
  const { rows } = await client.query(query, [name]);
  return rows[0] || null;
};

export const upsertByName = async ({ name, monthlyRequired = 0, reorderThreshold = 20 }, client = pool) => {
  const query = `
    INSERT INTO components (name, monthly_required, reorder_threshold)
    VALUES ($1, $2, $3)
    ON CONFLICT (name)
    DO UPDATE SET
      monthly_required = EXCLUDED.monthly_required,
      reorder_threshold = EXCLUDED.reorder_threshold
    RETURNING id, name, current_stock, monthly_required, reorder_threshold
  `;

  const { rows } = await client.query(query, [name, monthlyRequired, reorderThreshold]);
  return rows[0];
};

export const lockByIds = async (componentIds, client = pool) => {
  if (componentIds.length === 0) {
    return [];
  }

  const query = `
    SELECT id, name, current_stock, monthly_required, reorder_threshold
    FROM components
    WHERE id = ANY($1::bigint[])
    FOR UPDATE
  `;

  const { rows } = await client.query(query, [componentIds]);
  return rows;
};

export const updateStock = async (componentId, newStock, client = pool) => {
  const query = `
    UPDATE components
    SET current_stock = $1, updated_at = NOW()
    WHERE id = $2
    RETURNING id, name, current_stock, monthly_required, reorder_threshold
  `;

  const { rows } = await client.query(query, [newStock, componentId]);
  return rows[0] || null;
};
