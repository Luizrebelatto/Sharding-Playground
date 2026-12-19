import { pool } from "./database.js";
import type { User } from "../shared/types.js";

export async function createUser(user: User) {
  const result = await pool.query(
    `INSERT INTO users (user_id, name, email)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [user.userId, user.name, user.email]
  );

  return result.rows[0];
}

export async function findUser(userId: string) {
  const result = await pool.query(
    `SELECT * FROM users WHERE user_id = $1`,
    [userId]
  );

  return result.rows[0] ?? null;
}

export async function findAllUsers() {
  const result = await pool.query(
    `SELECT * FROM users`
  );

  return result.rows;
}

export async function countUsers() {
  const result = await pool.query(
    `SELECT COUNT(*) FROM users`
  );

  return Number(result.rows[0].count);
}