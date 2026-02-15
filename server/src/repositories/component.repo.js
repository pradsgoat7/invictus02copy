import pool from "../config/db.js";

export const findAll = async (client = pool) => {
  const query = `
    SELECT id, part_number, name, description, current_stock, monthly_required, reorder_threshold, created_at
    FROM components
    ORDER BY name ASC
  `;
  const { rows } = await client.query(query);
  return rows;
};

export const findById = async (componentId, client = pool) => {
  const query = `
    SELECT id, part_number, name, description, current_stock, monthly_required, reorder_threshold
    FROM components
    WHERE id = $1
  `;
  const { rows } = await client.query(query, [componentId]);
  return rows[0] || null;
};

export const findByName = async (name, client = pool) => {
  const query = `
    SELECT id, part_number, name, description, current_stock, monthly_required, reorder_threshold
    FROM components
    WHERE LOWER(name) = LOWER($1)
  `;
  const { rows } = await client.query(query, [name]);
  return rows[0] || null;
};

export const upsertByName = async (
  { name, partNumber = null, description = null, monthlyRequired = 0, reorderThreshold = 20 },
  client = pool
) => {
  const query = `
    INSERT INTO components (name, part_number, description, monthly_required, reorder_threshold)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (name)
    DO UPDATE SET
      part_number = COALESCE(components.part_number, EXCLUDED.part_number),
      description = COALESCE(EXCLUDED.description, components.description),
      monthly_required = EXCLUDED.monthly_required,
      reorder_threshold = EXCLUDED.reorder_threshold
    RETURNING id, part_number, name, description, current_stock, monthly_required, reorder_threshold
  `;

  const normalizedPartNumber =
    typeof partNumber === "string" && partNumber.trim() ? partNumber.trim() : null;
  const normalizedDescription =
    typeof description === "string" && description.trim() ? description.trim() : null;
  const { rows } = await client.query(query, [
    name,
    normalizedPartNumber,
    normalizedDescription,
    monthlyRequired,
    reorderThreshold
  ]);
  return rows[0];
};

export const lockByIds = async (componentIds, client = pool) => {
  if (componentIds.length === 0) {
    return [];
  }

  const query = `
    SELECT id, part_number, name, description, current_stock, monthly_required, reorder_threshold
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
    RETURNING id, part_number, name, description, current_stock, monthly_required, reorder_threshold
  `;

  const { rows } = await client.query(query, [newStock, componentId]);
  return rows[0] || null;
};

export const lockByName = async (name, client = pool) => {
  const query = `
    SELECT id, part_number, name, description, current_stock, monthly_required, reorder_threshold
    FROM components
    WHERE LOWER(name) = LOWER($1)
    FOR UPDATE
  `;

  const { rows } = await client.query(query, [name]);
  return rows[0] || null;
};
