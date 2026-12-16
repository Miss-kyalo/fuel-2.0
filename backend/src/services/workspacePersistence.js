import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../config/db.js';
import { store } from '../data/store.js';
import { v2Store } from '../data/v2Store.js';

const stateFile = path.resolve(process.env.WORKSPACE_STATE_FILE || './storage/workspace-state.json');
let persistenceMode = 'memory';
let persistenceError = null;
let persistQueue = Promise.resolve();
let mutationQueue = Promise.resolve();

function snapshot(persisted = false) {
  const v2 = persisted
    ? {
        ...v2Store,
        stationOwnerAuth: {
          ownerEmail: 'owner@athiriverfuel.co.ke',
          step: 1,
          tempVerified: false,
          passwordUpdated: false,
          twoFactorVerified: false,
        },
      }
    : v2Store;
  return JSON.stringify({ store, v2Store: v2 });
}

function restore(serialized) {
  const parsed = JSON.parse(serialized);
  Object.assign(store, parsed.store);
  Object.assign(v2Store, parsed.v2Store);
}

async function writeJsonState(serialized) {
  await fs.mkdir(path.dirname(stateFile), { recursive: true });
  const temporaryFile = `${stateFile}.${process.pid}.tmp`;
  await fs.writeFile(temporaryFile, serialized, { encoding: 'utf8', mode: 0o600 });
  await fs.rename(temporaryFile, stateFile);
  persistenceMode = 'json';
  persistenceError = null;
}

async function writePostgresState(serialized) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`
      CREATE TABLE IF NOT EXISTS workspace_state (
        id SMALLINT PRIMARY KEY CHECK (id = 1),
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await client.query(
      `INSERT INTO workspace_state (id, payload) VALUES (1, $1::jsonb)
       ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = CURRENT_TIMESTAMP`,
      [serialized]
    );
    await client.query('COMMIT');
    persistenceMode = 'postgres';
    persistenceError = null;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function readJsonState() {
  try {
    return await fs.readFile(stateFile, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

async function readPostgresState() {
  if (!pool) return null;
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS workspace_state (
        id SMALLINT PRIMARY KEY CHECK (id = 1),
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    const result = await client.query('SELECT payload FROM workspace_state WHERE id = 1');
    return result.rows[0]?.payload ? JSON.stringify(result.rows[0].payload) : null;
  } finally {
    client.release();
  }
}

export async function initializeWorkspacePersistence() {
  let serialized;
  if (pool) {
    try {
      serialized = await readPostgresState();
      persistenceMode = 'postgres';
    } catch (error) {
      persistenceError = error.message;
      console.error('[FuelGuard] PostgreSQL unavailable; attempting JSON state fallback:', error.message);
    }
  }
  if (!serialized) {
    serialized = await readJsonState();
    if (serialized) persistenceMode = 'json';
    else persistenceMode = pool ? 'postgres' : 'memory';
  }
  if (serialized) restore(serialized);
}

export function persistWorkspace() {
  const operation = persistQueue.then(async () => {
    const serialized = snapshot(true);
    if (pool && persistenceMode === 'postgres') {
      try {
        await writePostgresState(serialized);
        return;
      } catch (error) {
        persistenceError = error.message;
        console.error('[FuelGuard] PostgreSQL write failed; attempting JSON state fallback:', error.message);
      }
    }
    if (process.env.NODE_ENV !== 'test') {
      await writeJsonState(serialized);
      return;
    }
    persistenceMode = 'memory';
  });
  persistQueue = operation.catch(() => {});
  return operation;
}

export function workspacePersistenceMiddleware(req, res, next) {
  const method = req.method;
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return next();

  let releaseMutation;
  const precedingMutation = mutationQueue;
  mutationQueue = new Promise((resolve) => { releaseMutation = resolve; });
  precedingMutation.then(() => {
    let before;
    try {
      before = snapshot();
    } catch (error) {
      releaseMutation();
      next(error);
      return;
    }
    const sendJson = res.json.bind(res);
    let persistenceStarted = false;
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      releaseMutation();
    };
    res.once('finish', release);
    res.once('close', release);
    res.json = (body) => {
      if (res.statusCode >= 400 || persistenceStarted) return sendJson(body);
      persistenceStarted = true;
      persistWorkspace()
        .then(() => sendJson(body))
        .catch((error) => {
          restore(before);
          console.error('[FuelGuard] Failed to persist state mutation:', error);
          if (!res.headersSent) {
            res.status(503);
            sendJson({
              error: 'Persistence unavailable',
              message: 'The operation was rolled back because durable storage could not be reached.',
            });
          }
        });
      return res;
    };
    next();
  }).catch(next);
}

export function getPersistenceStatus() {
  return {
    mode: persistenceMode,
    databaseConfigured: Boolean(pool),
    lastError: persistenceError,
  };
}
