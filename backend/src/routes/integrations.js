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


router.get("/disputes", (_req, res) => {
const disputes = Array.isArray(store.disputes)
? store.disputes
: Array.isArray(v2Store.disputes)
  ? v2Store.disputes
  : [];
res.json({ ok: true, count: disputes.length, disputes });
});

router.post("/lpos", async (req, res, next) => {
try {
const { lpoNumber, clientName, authorizedLiters, vehiclePlate } = req.body || {};
const liters = Number(authorizedLiters);
if (!lpoNumber || !String(lpoNumber).trim() || !Number.isFinite(liters) || liters <= 0) {
  return res.status(400).json({
    error: "lpoNumber (non-empty string) and authorizedLiters (positive number) are required",
  });
}
if (!Array.isArray(store.lpos)) {
  store.lpos = [];
}
const record = {
  id: "lpo_" + Date.now(),
  lpoNumber: String(lpoNumber).trim(),
  clientName: clientName ? String(clientName).trim() : "External Client",
  authorizedLiters: liters,
  vehiclePlate: vehiclePlate ? String(vehiclePlate).trim().toUpperCase() : null,
  status: "pending",
  source: "integrations-api",
  createdAt: new Date().toISOString(),
};
store.lpos.push(record);
if (typeof persistWorkspace === "function") {
  await persistWorkspace();
}
return res.status(201).json({ ok: true, lpo: record });
} catch (err) {
return next(err);
}
});


router.get("/lpos", (req, res) => {
const allLpos = Array.isArray(store.lpos) ? store.lpos : [];
const statusFilter = req.query.status ? String(req.query.status).trim().toLowerCase() : "";
const lpos = statusFilter
? allLpos.filter((item) => String(item.status || "").toLowerCase() === statusFilter)
: allLpos;
res.json({ ok: true, count: lpos.length, lpos });
});

router.post("/deliveries", async (req, res, next) => {
try {
const { lpoRef, truckPlate, deliveredLiters, tankId, notes } = req.body || {};
const liters = Number(deliveredLiters);
if (!Number.isFinite(liters) || liters <= 0) {
  return res.status(400).json({ error: "deliveredLiters must be a positive number" });
}
if (!Array.isArray(store.deliveries)) {
  store.deliveries = [];
}
const record = {
  id: "del_" + Date.now(),
  lpoRef: lpoRef ? String(lpoRef).trim() : null,
  truckPlate: truckPlate ? String(truckPlate).trim().toUpperCase() : null,
  deliveredLiters: liters,
  tankId: tankId ? String(tankId).trim() : null,
  notes: notes ? String(notes).trim() : "",
  source: "integrations-api",
  recordedAt: new Date().toISOString(),
};
store.deliveries.push(record);
if (typeof persistWorkspace === "function") {
  await persistWorkspace();
}
return res.status(201).json({ ok: true, delivery: record });
} catch (err) {
return next(err);
}
});


router.get("/deliveries", (req, res) => {
const all = Array.isArray(store.deliveries) ? store.deliveries : [];
const lpoFilter = req.query.lpoRef ? String(req.query.lpoRef).trim().toLowerCase() : "";
const plateFilter = req.query.truckPlate ? String(req.query.truckPlate).trim().toUpperCase() : "";
const deliveries = all.filter((item) => {
if (lpoFilter && String(item.lpoRef || "").toLowerCase() !== lpoFilter) return false;
if (plateFilter && String(item.truckPlate || "").toUpperCase() !== plateFilter) return false;
return true;
});
res.json({ ok: true, count: deliveries.length, deliveries });
});

router.patch("/disputes/:id", async (req, res, next) => {
try {
const disputeId = String(req.params.id || "").trim();
const list = Array.isArray(store.disputes) ? store.disputes : [];
const target = list.find((d) => String(d.id) === disputeId);
if (!target) {
  return res.status(404).json({ error: "Dispute not found" });
}
const { status, actionTaken, creditNoteNumber } = req.body || {};
if (status !== undefined) target.status = String(status).trim();
if (actionTaken !== undefined) target.actionTaken = String(actionTaken).trim();
if (creditNoteNumber !== undefined) {
  target.creditNoteNumber = creditNoteNumber ? String(creditNoteNumber).trim() : null;
}
target.updatedAt = new Date().toISOString();
if (typeof persistWorkspace === "function") {
  await persistWorkspace();
}
return res.json({ ok: true, dispute: target });
} catch (err) {
return next(err);
}
});


router.get("/pumps", (_req, res) => {
  const pumps = Array.isArray(v2Store.pumps) ? v2Store.pumps : [];
  res.json({ ok: true, count: pumps.length, pumps });
});

router.get("/mpesa-callbacks", (req, res) => {
  const all = Array.isArray(v2Store.mpesaCallbacks) ? v2Store.mpesaCallbacks : [];
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const items = all.slice(-limit);
  res.json({ ok: true, count: items.length, total: all.length, mpesaCallbacks: items });
});

router.get("/bank-matches", (_req, res) => {
  const bankMatches = Array.isArray(v2Store.bankMatches) ? v2Store.bankMatches : [];
  res.json({ ok: true, count: bankMatches.length, bankMatches });
});

export default router;
