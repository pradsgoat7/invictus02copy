import pool from "../config/db.js";

export const findByPartCode = async (partCode, client = pool) => {
  const query = `SELECT id, part_code, created_at FROM pcbs WHERE part_code = $1`;
  const { rows } = await client.query(query, [partCode]);
  return rows[0] || null;
};

export const findById = async (id, client = pool) => {
  const query = `SELECT id, part_code, created_at FROM pcbs WHERE id = $1`;
  const { rows } = await client.query(query, [id]);
  return rows[0] || null;
};

export const getOrCreateByPartCode = async (partCode, client = pool) => {
  const query = `
    INSERT INTO pcbs (part_code)
    VALUES ($1)
    ON CONFLICT (part_code)
    DO UPDATE SET part_code = EXCLUDED.part_code
    RETURNING id, part_code, created_at
  `;
  const { rows } = await client.query(query, [partCode]);
  return rows[0];
};

export const upsertPcbComponent = async ({ pcbId, componentId, quantityRequired }, client = pool) => {
  const query = `
    INSERT INTO pcb_components (pcb_id, component_id, quantity_required)
    VALUES ($1, $2, $3)
    ON CONFLICT (pcb_id, component_id)
    DO UPDATE SET quantity_required = EXCLUDED.quantity_required
    RETURNING id, pcb_id, component_id, quantity_required
  `;

  const { rows } = await client.query(query, [pcbId, componentId, quantityRequired]);
  return rows[0];
};

export const getPcbComponentsForUpdate = async (pcbId, client = pool) => {
  const query = `
    SELECT
      pc.pcb_id,
      pc.component_id,
      pc.quantity_required,
      c.name AS component_name,
      c.current_stock,
      c.monthly_required,
      c.reorder_threshold
    FROM pcb_components pc
    INNER JOIN components c ON c.id = pc.component_id
    WHERE pc.pcb_id = $1
    FOR UPDATE OF c
  `;

  const { rows } = await client.query(query, [pcbId]);
  return rows;
};

export const listWithBom = async (client = pool) => {
  const query = `
    SELECT
      p.id,
      p.part_code,
      COALESCE(
        json_agg(
          json_build_object(
            'component_id', c.id,
            'component_name', c.name,
            'quantity_required', pc.quantity_required
          )
          ORDER BY c.name
        ) FILTER (WHERE c.id IS NOT NULL),
        '[]'::json
      ) AS bom
    FROM pcbs p
    LEFT JOIN pcb_components pc ON pc.pcb_id = p.id
    LEFT JOIN components c ON c.id = pc.component_id
    GROUP BY p.id, p.part_code
    ORDER BY p.part_code ASC
  `;

  const { rows } = await client.query(query);
  return rows;
};
