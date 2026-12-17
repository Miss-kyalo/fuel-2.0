import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });

const { Pool } = pg;

export const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.PG_POOL_MAX || 10),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 3000,
      ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: true } : undefined,
    })
  : null;

if (pool) {
  pool.on('error', (err) => {
    console.error('[FuelGuard DB Pool Error]', err.message);
  });
}

export async function query(text, params = []) {
  if (!pool) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return pool.query(text, params);
}
