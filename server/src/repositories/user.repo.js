import pool from "../config/db.js";

export const createUser = async ({ email, passwordHash }, client = pool) => {
  const query = `
    INSERT INTO users (email, password_hash)
    VALUES ($1, $2)
    RETURNING id, email, created_at
  `;

  const { rows } = await client.query(query, [email, passwordHash]);
  return rows[0];
};

export const findByEmail = async (email, client = pool) => {
  const query = `SELECT id, email, password_hash, created_at FROM users WHERE email = $1`;
  const { rows } = await client.query(query, [email]);
  return rows[0] || null;
};

export const findById = async (id, client = pool) => {
  const query = `SELECT id, email, created_at FROM users WHERE id = $1`;
  const { rows } = await client.query(query, [id]);
  return rows[0] || null;
};
