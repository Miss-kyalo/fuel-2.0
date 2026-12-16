import { Router } from 'express';
import { v2Store } from '../data/v2Store.js';
import { store } from '../data/store.js';

const router = Router();

function requireStationOwner2FA(_req, res, next) {
  if (!v2Store.stationOwnerAuth.twoFactorVerified) {
    return res.status(403).json({ error: 'Complete station owner 2FA setup before this operation.' });
  }
  next();
}

router.get('/workspace', (_req, res) => {
  res.json({
    ...v2Store,
    mpesaCallbacks: v2Store.mpesaCallbacks,
    tanks: store.tanks,
    vehicles: store.vehicles,
    statements: store.statements,
    outstandingBalance: store.outstandingBalance,
    creditLimit: store.creditLimit,
    lpos: store.lpos,
    fuelEntries: store.fuelEntries,
  });
});

router.post('/station-auth/verify-temp', (req, res) => {
  const { ownerEmail, tempPassword } = req.body;
  if (!ownerEmail || !tempPassword) {
    return res.status(400).json({ error: 'Owner email and temporary password are required.' });
  }
  v2Store.stationOwnerAuth = {
    ...v2Store.stationOwnerAuth,
    ownerEmail,
    tempVerified: true,
    step: 2,
  };
  res.json({ stationOwnerAuth: v2Store.stationOwnerAuth });
});

router.post('/station-auth/reset-password', (req, res) => {
  const { newPassword } = req.body;
  if (!v2Store.stationOwnerAuth.tempVerified) {
    return res.status(409).json({ error: 'Verify temporary credentials first.' });
  }
  if (typeof newPassword !== 'string' || newPassword.length < 12) {
    return res.status(400).json({ error: 'Password must be at least 12 characters.' });
  }
  v2Store.stationOwnerAuth = {
    ...v2Store.stationOwnerAuth,
    passwordUpdated: true,
    step: 3,
  };
  res.json({ stationOwnerAuth: v2Store.stationOwnerAuth });
});

router.post('/station-auth/verify-2fa', (req, res) => {
  const { code } = req.body;
  if (!v2Store.stationOwnerAuth.passwordUpdated) {
    return res.status(409).json({ error: 'Set a permanent password first.' });
  }
  if (!/^\d{6}$/.test(String(code || ''))) {
    return res.status(400).json({ error: 'Enter a valid six-digit authenticator code.' });
  }
  v2Store.stationOwnerAuth = {
    ...v2Store.stationOwnerAuth,
    twoFactorVerified: true,
    step: 4,
  };
  res.json({ stationOwnerAuth: v2Store.stationOwnerAuth });
});

router.put('/etims/config', requireStationOwner2FA, (req, res) => {
  v2Store.etimsConfig = { ...v2Store.etimsConfig, ...req.body };
  res.json({ etimsConfig: v2Store.etimsConfig });
});

router.post('/tanks', requireStationOwner2FA, (req, res) => {
  const { name, grade, capacityLiters, currentLiters = 0, probeChannel } = req.body;
  const capacity = Number(capacityLiters);
  const current = Number(currentLiters);
  if (!name || !grade || !Number.isFinite(capacity) || capacity <= 0 ||
      !Number.isFinite(current) || current < 0 || current > capacity) {
    return res.status(400).json({ error: 'Provide a valid tank name, grade, capacity, and current volume.' });
  }
  const tank = {
    id: `TANK-${store.tanks.length + 1}`,
    name,
    grade,
    capacityLiters: capacity,
    currentLiters: current,
    probeChannel: probeChannel || `ATG-CH-0${store.tanks.length + 1}`,
    lastDelivery: 'Initial Commissioning',
    status: 'Paired',
  };
  store.tanks.push(tank);
  res.status(201).json({ tank, tanks: store.tanks });
});

router.post('/pumps', requireStationOwner2FA, (req, res) => {
  const { nozzle, grade, tankId, controllerPort, attendant } = req.body;
  if (!nozzle || !grade || !store.tanks.some((tank) => tank.id === tankId)) {
    return res.status(400).json({ error: 'Choose a nozzle, grade, and valid source tank.' });
  }
  const number = String(v2Store.pumps.length + 1).padStart(2, '0');
  const pump = {
    id: `PUMP-${number}`,
    label: `Pump ${number} • ${nozzle} (${grade})`,
    nozzle,
    grade,
    tankId,
    controllerPort: controllerPort || `Loop-${number}`,
    attendant: attendant || 'Station Attendant',
    status: 'Idle / Ready',
    dispensedLiters: 0,
    targetLiters: 0,
    flowRateLpm: 0,
    totalValue: 0,
    truckPlate: null,
    clientName: null,
    lpoRef: null,
    mpesaRef: null,
  };
  v2Store.pumps.push(pump);
  res.status(201).json({ pump, pumps: v2Store.pumps });
});

router.post('/pumps/:id/action', requireStationOwner2FA, (req, res) => {
  const pump = v2Store.pumps.find((item) => item.id === req.params.id);
  if (!pump) return res.status(404).json({ error: 'Pump not found.' });

  const { action, targetLiters } = req.body;
  if (action === 'authorize') {
    const { truckPlate, lpoRef } = req.body;
    const liters = Number(targetLiters);
    if (!truckPlate || !Number.isFinite(liters) || liters <= 0) {
      return res.status(400).json({ error: 'Truck plate and valid authorized liters are required.' });
    }
    pump.status = 'Authorized • Waiting for Hook';
    pump.truckPlate = String(truckPlate).toUpperCase();
    pump.lpoRef = lpoRef || null;
    pump.clientName = store.brand.clientName;
    pump.targetLiters = liters;
    pump.dispensedLiters = 0;
    pump.flowRateLpm = 0;
    pump.totalValue = 0;
    return res.json({ pump, pumps: v2Store.pumps });
  }
  if (action === 'pause' || action === 'resume' || action === 'emergency_stop') {
    pump.status =
      action === 'pause'
        ? 'Paused • Nozzle Held'
        : action === 'resume'
          ? 'Dispensing Live'
          : 'EMERGENCY STOP LOCKED';
    pump.flowRateLpm = action === 'resume' ? 42.5 : 0;
  } else if (action === 'start') {
    const liters = Number(targetLiters || pump.targetLiters || 420);
    if (!Number.isFinite(liters) || liters <= 0) {
      return res.status(400).json({ error: 'Target liters must be greater than zero.' });
    }
    pump.status = 'Dispensing Live';
    pump.targetLiters = liters;
    pump.dispensedLiters = Number((liters * 0.65).toFixed(1));
    pump.flowRateLpm = 42.5;
    pump.totalValue = Math.round(pump.dispensedLiters * 200);
  } else if (action === 'complete') {
    if (!pump.targetLiters || pump.status === 'EMERGENCY STOP LOCKED') {
      return res.status(409).json({ error: 'This pump cannot complete the current dispense.' });
    }
    const liters = Number(pump.targetLiters);
    const amount = Math.round(liters * 200);
    const fuelEntry = {
      id: `FUEL-2026-0${882 + store.fuelEntries.length}`,
      date: new Date().toLocaleDateString('en-GB'),
      time: new Date().toLocaleTimeString('en-GB'),
      truckPlate: pump.truckPlate || 'Walk-in',
      driver: 'Forecourt Customer',
      pump: pump.label,
      grade: pump.grade,
      liters,
      rate: 200,
      contractRate: 200,
      totalValue: amount,
      lpoNumber: pump.lpoRef || 'FORECOURT',
      invoiceNumber: `TSCT-01-${Date.now()}`,
      clientName: pump.clientName || 'Walk-in Customer',
      kraVerified: true,
      creditNoteNumber: null,
    };
    store.fuelEntries.unshift(fuelEntry);
    store.outstandingBalance += amount;
    const tank = store.tanks.find((item) => item.id === pump.tankId);
    if (tank) tank.currentLiters = Math.max(0, tank.currentLiters - liters);
    const lpoId = String(pump.lpoRef || '').split(' • ')[0];
    store.lpos = store.lpos.map((lpo) =>
      lpo.id === lpoId ? { ...lpo, status: 'Dispensed & Invoiced' } : lpo
    );
    pump.status = 'Complete • eTIMS Signed';
    pump.dispensedLiters = liters;
    pump.flowRateLpm = 0;
    pump.totalValue = amount;
    return res.json({
      pump,
      pumps: v2Store.pumps,
      fuelEntry,
      fuelEntries: store.fuelEntries,
      lpos: store.lpos,
      tanks: store.tanks,
      outstandingBalance: store.outstandingBalance,
    });
  } else {
    return res.status(400).json({ error: 'Unsupported pump action.' });
  }

  res.json({ pump, pumps: v2Store.pumps });
});

router.post('/mpesa/callback', (req, res) => {
  const { mpesaRef, accountRef, amount } = req.body;
  const paymentAmount = Number(amount);
  if (!mpesaRef || !accountRef || !Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    return res.status(400).json({ error: 'M-Pesa reference, account, and positive amount are required.' });
  }
  const pumpNumber = String(accountRef).match(/PUMP(\d+)/i)?.[1];
  const pump = pumpNumber
    ? v2Store.pumps.find((item) => Number(item.id.slice(-2)) === Number(pumpNumber))
    : null;
  const callback = {
    id: `CB-${String(Date.now()).slice(-6)}`,
    timestamp: new Date().toLocaleString('en-GB'),
    mpesaRef,
    accountRef,
    amount: paymentAmount,
    pumpNozzle: pump?.label || 'Unmatched',
    customer: pump?.clientName || 'Unmatched mobile payment',
    matchStatus: pump ? `Matched to ${pump.id}` : 'Needs manual match',
    etimsStatus: pump ? 'eTIMS Signed' : 'Pending Match',
  };
  v2Store.mpesaCallbacks.unshift(callback);
  if (pump) {
    pump.mpesaRef = mpesaRef;
    pump.status = 'M-Pesa C2B Paid';
    pump.totalValue = paymentAmount;
  }
  res.status(201).json({ callback, mpesaCallbacks: v2Store.mpesaCallbacks, pumps: v2Store.pumps });
});

router.post('/bank-reconciliations/import', (req, res) => {
  const { transactions } = req.body;
  if (!Array.isArray(transactions) || transactions.length === 0) {
    return res.status(400).json({ error: 'Provide at least one parsed statement transaction.' });
  }
  const clients = [...new Set([store.brand.clientName, ...store.lpos.map((lpo) => lpo.clientName)])];
  const imported = transactions.map((transaction, index) => {
    const depositorName = String(transaction.depositorName || '').trim();
    const normalized = depositorName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const exact = clients.find((client) =>
      normalized === client.toLowerCase().replace(/[^a-z0-9]/g, '')
    );
    const probable = clients.find((client) =>
      normalized.includes(client.toLowerCase().split(/\s+/)[0])
    );
    const proposedClient = exact || probable || '';
    const amount = Number(transaction.amount);
    if (!Number.isFinite(amount) || amount <= 0) return null;
    return {
      id: `IMP-${Date.now()}-${index}`,
      date: transaction.date || new Date().toLocaleDateString('en-GB'),
      bankRef: String(transaction.bankRef || `IMPORT-${Date.now()}-${index}`),
      depositorName,
      amount,
      proposedClient,
      confidence: exact ? 99 : probable ? 72 : 32,
      rule: exact ? 'Exact client name match' : probable ? 'Possible client name match' : 'Low confidence • manual review',
      receiptStatus: 'Missing Receipt • Statement Fallback',
      status: exact || probable ? 'Awaiting Confirm' : 'Manual Review',
    };
  }).filter(Boolean);
  v2Store.bankMatches = [...imported, ...v2Store.bankMatches];
  res.status(201).json({ bankMatches: v2Store.bankMatches, importedCount: imported.length });
});

router.post('/payments', (req, res) => {
  const { amount, method, reference } = req.body;
  const paymentAmount = Number(amount);
  if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    return res.status(400).json({ error: 'Payment amount must be greater than zero.' });
  }
  if (!['Bank EFT/RTGS', 'Cash', 'M-Pesa'].includes(method)) {
    return res.status(400).json({ error: 'Choose a supported payment method.' });
  }

  store.outstandingBalance = Math.max(0, store.outstandingBalance - paymentAmount);
  const entry = {
    id: `STMT-${Date.now()}`,
    date: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    docRef: reference || `${method.toUpperCase()}-${Date.now()}`,
    lpoRef: '—',
    type: method === 'M-Pesa' ? 'M-Pesa Paybill' : 'Payment',
    description: `${method} payment recorded`,
    debit: 0,
    credit: paymentAmount,
    balance: store.outstandingBalance,
    status: 'Reconciled',
  };
  store.statements.unshift(entry);
  res.status(201).json({
    entry,
    statements: store.statements,
    outstandingBalance: store.outstandingBalance,
  });
});

router.post('/bank-reconciliations/confirm', requireStationOwner2FA, (req, res) => {
  const { ids, assignedClient } = req.body;
  if (!Array.isArray(ids) || ids.length === 0 || !assignedClient) {
    return res.status(400).json({ error: 'Select transactions and assign a client.' });
  }

  let totalCredited = 0;
  v2Store.bankMatches = v2Store.bankMatches.map((item) => {
    if (!ids.includes(item.id) || item.status === 'Confirmed & Posted') return item;
    totalCredited += item.amount;
    return { ...item, proposedClient: assignedClient, status: 'Confirmed & Posted' };
  });

  if (totalCredited > 0) {
    store.outstandingBalance = Math.max(0, store.outstandingBalance - totalCredited);
    store.statements.unshift({
      id: `STMT-${Date.now()}`,
      date: new Date().toLocaleDateString('en-GB'),
      docRef: 'BANK-RECON',
      lpoRef: '—',
      type: 'Bank Payment',
      description: `Approved bank statement payment • ${assignedClient}`,
      debit: 0,
      credit: totalCredited,
      balance: store.outstandingBalance,
      status: 'Reconciled',
    });
  }

  res.json({
    bankMatches: v2Store.bankMatches,
    outstandingBalance: store.outstandingBalance,
    statements: store.statements,
  });
});

router.post('/vehicles', (req, res) => {
  const { plate, type, driver, dailyLimit } = req.body;
  if (!plate || !driver) return res.status(400).json({ error: 'Plate and driver are required.' });
  const normalizedPlate = String(plate).trim().toUpperCase();
  if (store.vehicles.some((vehicle) => vehicle.plate === normalizedPlate)) {
    return res.status(409).json({ error: 'A vehicle with this plate already exists.' });
  }
  const limit = Number(dailyLimit);
  if (!Number.isFinite(limit) || limit <= 0) {
    return res.status(400).json({ error: 'Daily limit must be greater than zero.' });
  }
  const vehicle = {
    plate: normalizedPlate,
    type: type || 'Fleet Vehicle',
    driver: String(driver).trim(),
    dailyLimit: limit,
    usedToday: 0,
    status: 'Active',
  };
  store.vehicles.push(vehicle);
  res.status(201).json({ vehicle, vehicles: store.vehicles });
});

export default router;
