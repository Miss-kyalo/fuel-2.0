import { Router } from 'express';
import multer from 'multer';
import { store } from '../data/store.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'fuelguard-backend', timestamp: new Date().toISOString() });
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

router.put('/brand', (req, res) => {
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

router.post('/lpos', upload.single('paperLpo'), (req, res) => {
  const { truckPlate, driver, grade, authorizedLiters, rate, route } = req.body;
  const litersNum = Number(authorizedLiters || 420);
  const rateNum = Number(rate || 200);
  const id = `eLPO-2026-${9422 + store.lpos.length}`;

  const created = {
    id,
    clientName: store.brand.clientName,
    kraPin: store.brand.clientPin,
    truckPlate: (truckPlate || 'KDA 111A').toUpperCase(),
    driver: driver || 'James Mwangi',
    grade: grade || 'Diesel',
    authorizedLiters: litersNum,
    rate: rateNum,
    totalValue: litersNum * rateNum,
    validity: 'Valid for 14 Days (Until Dec 30, 2026)',
    status: 'Approved & Ready for Dispatch',
    route: route || 'Nairobi - Mombasa transit fueling',
    createdAt: '16 Dec 2026',
    ocrFile: req.file ? req.file.originalname : 'paper_lpo_77182.pdf',
  };

  store.lpos.unshift(created);
  res.status(201).json({ lpo: created, lpos: store.lpos });
});

router.post('/dispatch/authorize', (req, res) => {
  const { lpoId, pump } = req.body;
  const targetLpo = store.lpos.find((l) => l.id === lpoId);
  if (!targetLpo) {
    return res.status(404).json({ error: 'e-LPO not found' });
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
  const invoiceNumber = `TSCT-01-20261216-00${43 + store.fuelEntries.length}`;

  const entry = {
    id: fuelId,
    date: '16 Dec 2026',
    time: '07:19 AM',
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
  const id = `DISP-0${414 + store.disputes.length}`;
  const created = {
    id,
    dateRaised: '16 Dec 2026',
    clientName: store.brand.clientName,
    status: 'Under Review',
    actionTaken: 'Reviewing terms',
    etimsStatus: 'Pending Approval',
    creditNoteNumber: null,
    ...req.body,
  };
  store.disputes.unshift(created);
  res.status(201).json({ dispute: created, disputes: store.disputes });
});

router.post('/disputes/:id/resolve', (req, res) => {
  const { approved } = req.body;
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
      date: '16 Dec 2026',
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

router.post('/deliveries/upload', upload.single('invoice'), (req, res) => {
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
  const variancePct = Number(((variance / invL) * 100).toFixed(2));
  const totalCost = invL * Number(rate);

  const delivery = {
    id: `DEL-00${store.deliveries.length + 1}`,
    date: '16 Dec 2026',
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
    attachment: req.file ? req.file.originalname : `rubis_invoice_${invoiceRef}.pdf`,
    status: Math.abs(variancePct) > store.brand.varianceAlertPercent ? 'Variance Flagged' : 'Reconciled',
  };

  store.deliveries.unshift(delivery);
  res.status(201).json({ delivery, deliveries: store.deliveries });
});

router.post('/deliveries/:id/reconcile', (req, res) => {
  const { flagDispute } = req.body;
  store.deliveries = store.deliveries.map((d) =>
    d.id === req.params.id
      ? { ...d, status: flagDispute ? 'Shortage Disputed' : 'Reconciled' }
      : d
  );
  res.json({ deliveries: store.deliveries });
});

export default router;
