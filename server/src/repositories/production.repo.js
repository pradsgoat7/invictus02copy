import pool from "../config/db.js";

export const createLog = async ({ pcbId, quantity, source = "MANUAL", createdBy = null }, client = pool) => {
  const query = `
    INSERT INTO production_logs (pcb_id, quantity, source, created_by)
    VALUES ($1, $2, $3, $4)
    RETURNING id, pcb_id, quantity, source, created_by, created_at
  `;

  const { rows } = await client.query(query, [pcbId, quantity, source, createdBy]);
  return rows[0];
};

export const listLogs = async ({ limit = 100, offset = 0 } = {}, client = pool) => {
  const query = `
    SELECT pl.id, p.part_code, pl.quantity, pl.source, pl.created_by, pl.created_at
    FROM production_logs pl
    INNER JOIN pcbs p ON p.id = pl.pcb_id
    ORDER BY pl.created_at DESC
    LIMIT $1 OFFSET $2
  `;

  const { rows } = await client.query(query, [limit, offset]);
  return rows;
};

export const getProductionSummary = async (client = pool) => {
  const query = `
    SELECT p.part_code, SUM(pl.quantity)::bigint AS total_produced, COUNT(*)::bigint AS production_events
    FROM production_logs pl
    INNER JOIN pcbs p ON p.id = pl.pcb_id
    GROUP BY p.part_code
    ORDER BY total_produced DESC
  `;

  const { rows } = await client.query(query);
  return rows;
};
