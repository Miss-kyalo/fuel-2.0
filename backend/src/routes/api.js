import { Router } from 'express';
import multer from 'multer';
import { store } from '../data/store.js';
import { listStoredFiles, saveUploadedFile, validateUpload } from '../services/storageService.js';
import { requireStationOwner2FA } from '../middleware/stationOwnerGate.js';
import { getPersistenceStatus } from '../services/workspacePersistence.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const error = validateUpload({
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: 0,
      buffer: Buffer.alloc(0),
    });
    if (error && !error.includes('signature') && !error.includes('binary data')) {
      const uploadError = new Error(error);
      uploadError.status = 400;
      callback(uploadError);
      return;
    }
    callback(null, true);
  },
});

function formatToday() {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'fuelguard-backend',
    persistence: getPersistenceStatus(),
    timestamp: new Date().toISOString(),
  });
});

router.get('/workspace', (_req, res) => {
  res.json({
    brand: store.brand,
    creditLimit: store.creditLimit,
    outstandingBalance: store.outstandingBalance,
    tanks: store.tanks,
    vehicles: store.vehicles,
    lpos: store.lpos,
    fuelEntries: store.fuelEntries,
    deliveries: store.deliveries,
    disputes: store.disputes,
    statements: store.statements,
  });
});

router.put('/brand', requireStationOwner2FA, (req, res) => {
  store.brand = { ...store.brand, ...req.body };
  res.json({ brand: store.brand });
});

router.post('/onboarding/activate', (req, res) => {
  const { clientName, kraPin, twoFactorCode } = req.body;
  if (!twoFactorCode || String(twoFactorCode).length < 6) {
    return res.status(400).json({ error: 'Valid 6-digit 2FA code is required' });
  }
  store.brand = {
    ...store.brand,
    clientName: clientName || store.brand.clientName,
    clientPin: kraPin || store.brand.clientPin,
    onboarded: true,
    twoFactorEnabled: true,
  };
  res.json({ activated: true, brand: store.brand });
});

router.get('/storage/files', async (_req, res, next) => {
  try {
    res.json({ records: store.storedFiles, filesOnDisk: await listStoredFiles() });
  } catch (error) {
    next(error);
  }
});

router.post('/storage/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file provided.' });
    const file = await saveUploadedFile(req.file, req.body.category || 'documents');
    store.storedFiles.unshift(file);
    res.status(201).json({ file, storedFiles: store.storedFiles });
  } catch (error) {
    next(error);
  }
});

router.post('/lpos', upload.single('paperLpo'), async (req, res, next) => {
  try {
    const { truckPlate, driver, grade, authorizedLiters, rate, route } = req.body;
    const litersNum = Number(authorizedLiters);
    const rateNum = Number(rate);
    if (
      !truckPlate ||
      !driver ||
      !grade ||
      !Number.isFinite(litersNum) ||
      litersNum <= 0 ||
      !Number.isFinite(rateNum) ||
      rateNum <= 0
    ) {
      return res.status(400).json({ error: 'Valid vehicle, driver, fuel grade, liters, and rate are required.' });
    }
    const storedFile = req.file ? await saveUploadedFile(req.file, 'lpos') : null;
    const id = `eLPO-2026-${9422 + store.lpos.length}`;

    const created = {
      id,
      clientName: store.brand.clientName,
      kraPin: store.brand.clientPin,
      truckPlate: String(truckPlate).trim().toUpperCase(),
      driver: String(driver).trim(),
      grade,
      authorizedLiters: litersNum,
      rate: rateNum,
      totalValue: litersNum * rateNum,
      validity: 'Valid for 14 Days',
      status: 'Approved & Ready for Dispatch',
      route: route || 'Nairobi - Mombasa transit fueling',
      createdAt: formatToday(),
      ocrFile: storedFile?.originalName || null,
      storedFileId: storedFile?.id || null,
    };

    if (storedFile) store.storedFiles.unshift(storedFile);
    store.lpos.unshift(created);
    res.status(201).json({ lpo: created, lpos: store.lpos });
  } catch (error) {
    next(error);
  }
});

router.post('/dispatch/authorize', requireStationOwner2FA, (req, res) => {
  const { lpoId, pump } = req.body;
  const targetLpo = store.lpos.find((l) => l.id === lpoId);
  if (!targetLpo) {
    return res.status(404).json({ error: 'e-LPO not found' });
  }
  if (targetLpo.status === 'Dispensed & Invoiced') {
    return res.status(409).json({ error: 'This e-LPO has already been dispensed and invoiced.' });
  }

  targetLpo.status = 'Dispensed & Invoiced';

  store.tanks = store.tanks.map((t) => {
    const matchDiesel = targetLpo.grade.toLowerCase().includes('diesel') && t.id === 'TANK-1';
    const matchPetrol = targetLpo.grade.toLowerCase().includes('petrol') && t.id === 'TANK-2';
    if (matchDiesel || matchPetrol) {
      return {
        ...t,
        currentLiters: Math.max(0, t.currentLiters - Number(targetLpo.authorizedLiters)),
      };
    }
    return t;
  });

  const fuelId = `FUEL-2026-0${882 + store.fuelEntries.length}`;
  const invoiceNumber = `TSCT-01-${Date.now()}`;

  const entry = {
    id: fuelId,
    date: formatToday(),
    time: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    truckPlate: targetLpo.truckPlate,
    driver: targetLpo.driver,
    pump: pump || 'Pump 1',
    grade: targetLpo.grade,
    liters: targetLpo.authorizedLiters,
    rate: targetLpo.rate,
    contractRate: targetLpo.rate,
    totalValue: targetLpo.totalValue,
    lpoNumber: targetLpo.id,
    invoiceNumber,
    clientName: targetLpo.clientName,
    kraVerified: true,
    creditNoteNumber: null,
  };

  store.fuelEntries.unshift(entry);
  store.outstandingBalance += targetLpo.totalValue;

  res.status(201).json({
    entry,
    fuelEntries: store.fuelEntries,
    tanks: store.tanks,
    lpos: store.lpos,
    outstandingBalance: store.outstandingBalance,
  });
});

router.post('/disputes', (req, res) => {
  const {
    fuelEntryId,
    invoiceRef,
    lpoRef,
    truckPlate,
    liters,
    billedRate,
    contractRate,
    billedAmount,
    expectedAmount,
    disputedAmount,
    category,
    notes,
    attachment,
  } = req.body;

  const amount = Number(disputedAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Disputed amount must be greater than zero.' });
  }

  const id = `DISP-0${414 + store.disputes.length}`;
  const created = {
    id,
    dateRaised: formatToday(),
    clientName: store.brand.clientName,
    fuelEntryId: fuelEntryId || null,
    invoiceRef: invoiceRef || null,
    lpoRef: lpoRef || null,
    truckPlate: truckPlate || null,
    liters: liters !== undefined ? Number(liters) : null,
    billedRate: billedRate !== undefined ? Number(billedRate) : null,
    contractRate: contractRate !== undefined ? Number(contractRate) : null,
    billedAmount: billedAmount !== undefined ? Number(billedAmount) : null,
    expectedAmount: expectedAmount !== undefined ? Number(expectedAmount) : null,
    disputedAmount: amount,
    category: category || 'General Billing Query',
    notes: notes || '',
    attachment: attachment || null,
    status: 'Under Review',
    actionTaken: 'Reviewing terms',
    etimsStatus: 'Pending Approval',
    creditNoteNumber: null,
  };
  store.disputes.unshift(created);
  res.status(201).json({ dispute: created, disputes: store.disputes });
});

router.post('/disputes/:id/resolve', requireStationOwner2FA, (req, res) => {
  const { approved } = req.body;
  const target = store.disputes.find((d) => d.id === req.params.id);
  if (!target) {
    return res.status(404).json({ error: 'Dispute not found.' });
  }
  const cnNumber = `CN-2026-0${413 + store.disputes.length}`;
  let creditAmount = 0;

  store.disputes = store.disputes.map((d) => {
    if (d.id !== req.params.id) return d;
    if (approved) {
      creditAmount = Number(d.disputedAmount || 0);
      return {
        ...d,
        status: 'Resolved',
        actionTaken: 'Approved (Rate Adj.)',
        etimsStatus: 'CN Signed • KRA Registered',
        creditNoteNumber: cnNumber,
      };
    }
    return {
      ...d,
      status: 'Declined',
      actionTaken: 'Declined by Station',
      etimsStatus: 'Closed • No Adjustment',
    };
  });

  if (approved && creditAmount > 0) {
    store.outstandingBalance = Math.max(0, store.outstandingBalance - creditAmount);
    store.statements.unshift({
      id: `STMT-${Date.now()}`,
      date: formatToday(),
      docRef: cnNumber,
      lpoRef: req.params.id,
      type: 'Credit Note',
      description: `Approved KRA eTIMS Credit Note (${req.params.id})`,
      debit: 0,
      credit: creditAmount,
      balance: store.outstandingBalance,
      status: 'Applied',
    });
  }

  res.json({
    disputes: store.disputes,
    outstandingBalance: store.outstandingBalance,
    statements: store.statements,
  });
});

router.post('/deliveries/upload', requireStationOwner2FA, upload.single('invoice'), async (req, res, next) => {
  try {
    const {
      supplier = 'Rubis Energy Kenya',
      invoiceRef = 'SUP-2026-8912',
      grade = 'Diesel',
      tankId = 'Tank 1',
      invoiceLiters = 15000,
      openingDip = 2100,
      postDip = 16920,
      rate = 194.5,
    } = req.body;

    const invL = Number(invoiceLiters);
    const openD = Number(openingDip);
    const postD = Number(postDip);
    const tankRise = postD - openD;
    const variance = tankRise - invL;
    if (
      !Number.isFinite(invL) ||
      invL <= 0 ||
      !Number.isFinite(openD) ||
      openD < 0 ||
      !Number.isFinite(postD) ||
      postD < 0 ||
      !Number.isFinite(Number(rate)) ||
      Number(rate) <= 0
    ) {
      return res.status(400).json({ error: 'Invoice volume, dips, and unit rate must be valid positive amounts.' });
    }
    const storedFile = req.file ? await saveUploadedFile(req.file, 'deliveries') : null;
    const variancePct = Number(((variance / invL) * 100).toFixed(2));
    const totalCost = invL * Number(rate);

    const delivery = {
      id: `DEL-00${store.deliveries.length + 1}`,
      date: formatToday(),
      invoiceRef,
      supplier,
      grade,
      tankId,
      invoiceLiters: invL,
      openingDip: openD,
      postDip: postD,
      tankRise,
      variance,
      variancePct,
      rate: Number(rate),
      totalCost,
      attachment: storedFile?.originalName || `rubis_invoice_${invoiceRef}.pdf`,
      storedFileId: storedFile?.id || null,
      status: Math.abs(variancePct) > store.brand.varianceAlertPercent ? 'Variance Flagged' : 'Reconciled',
    };

    store.deliveries.unshift(delivery);
    if (storedFile) store.storedFiles.unshift(storedFile);
    res.status(201).json({ delivery, deliveries: store.deliveries });
  } catch (error) {
    next(error);
  }
});

router.post('/deliveries/:id/reconcile', requireStationOwner2FA, (req, res) => {
  const { flagDispute } = req.body;
  store.deliveries = store.deliveries.map((d) =>
    d.id === req.params.id
      ? { ...d, status: flagDispute ? 'Shortage Disputed' : 'Reconciled' }
      : d
  );
  res.json({ deliveries: store.deliveries });
});

export default router;
