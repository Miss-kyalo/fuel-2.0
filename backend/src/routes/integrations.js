import express from 'express';
import { store } from '../data/store.js';
import { v2Store } from '../data/v2Store.js';
import { getPersistenceStatus, persistWorkspace } from '../services/workspacePersistence.js';

const router = express.Router();

router.use((req, res, next) => {
const configuredKey = process.env.INTEGRATION_API_KEY;
if (!configuredKey) {
if (process.env.NODE_ENV === 'production') {
  return res.status(503).json({ error: 'Integration API key is not configured' });
}
return next();
}
const provided = req.get('x-api-key') || req.get('authorization')?.replace(/^Bearer\s+/i, '');
if (provided !== configuredKey) {
return res.status(401).json({ error: 'Unauthorized integration request' });
}
return next();
});

router.get('/status', (_req, res) => {
res.json({
ok: true,
service: 'fuelguard-backend',
persistence: getPersistenceStatus(),
timestamp: new Date().toISOString(),
});
});

router.get('/summary', (_req, res) => {
const counts = {};
for (const [k, v] of Object.entries(store || {})) {
if (Array.isArray(v)) counts[k] = v.length;
}
const v2Counts = {};
for (const [k, v] of Object.entries(v2Store || {})) {
if (Array.isArray(v)) v2Counts[k] = v.length;
}
res.json({
ok: true,
service: 'fuelguard-backend',
environment: process.env.NODE_ENV || 'development',
persistence: getPersistenceStatus(),
counts,
v2Counts,
timestamp: new Date().toISOString(),
});
});

router.post('/events', async (req, res, next) => {
try {
const { eventType, referenceId, payload } = req.body || {};
if (!eventType || typeof eventType !== 'string' || !eventType.trim()) {
  return res.status(400).json({ error: 'eventType is required and must be a non-empty string' });
}
if (!Array.isArray(store.integrationEvents)) {
  store.integrationEvents = [];
}
const record = {
  id: `evt_${Date.now()}`,
  eventType: eventType.trim(),
  referenceId: referenceId ? String(referenceId).trim() : null,
  payload: payload && typeof payload === 'object' ? payload : {},
  receivedAt: new Date().toISOString(),
};
store.integrationEvents.push(record);
if (typeof persistWorkspace === 'function') {
  await persistWorkspace();
}
return res.status(202).json({
  ok: true,
  accepted: true,
  event: record,
});
} catch (err) {
return next(err);
}
});

export default router;
