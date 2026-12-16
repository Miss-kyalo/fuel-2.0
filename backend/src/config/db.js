import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

export const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : null;

export async function query(text, params = []) {
  if (!pool) {
    return { rows: [], fallback: true };
  }
  return pool.query(text, params);
}
