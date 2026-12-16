// src/context/FuelGuardContext.jsx
import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import {
  INITIAL_BRAND_SETTINGS,
  INITIAL_TANKS,
  INITIAL_VEHICLES,
  INITIAL_FUEL_ENTRIES,
  INITIAL_LPOS,
  INITIAL_DISPUTES,
  INITIAL_DELIVERIES,
  INITIAL_STATEMENTS,
} from '../data/mockData';
import { apiClient } from '../services/api';
import {
  INITIAL_BANK_MATCHES,
  INITIAL_ETIMS_CONFIG,
  INITIAL_PUMPS,
  INITIAL_STATION_AUTH,
} from '../data/v2Data';
import {
  buildFuelingCompleteNotification,
  buildNewLpoNotification,
  buildDiscrepancyNotification,
  dispatchBrowserNotification,
  sendBackendNotification,
} from '../utils/notifications';

const FuelGuardContext = createContext(null);
const CACHE_KEY = 'fuelguard_state_v3';
const DEFAULT_RATE_KES = 200;

function formatDisplayDate(date = new Date()) {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function readWorkspaceCache() {
  try {
    const stored = window.localStorage.getItem(CACHE_KEY);
    if (!stored) return {};
    const cache = JSON.parse(stored);
    return cache && typeof cache === 'object' && !Array.isArray(cache) ? cache : {};
  } catch (error) {
    console.warn('[FuelGuard] Unable to read saved workspace cache:', error);
    return {};
  }
}

export function FuelGuardProvider({ children }) {
  const [cachedWorkspace] = useState(readWorkspaceCache);
  const [activePortal, setActivePortal] = useState('station');
  const [stationTab, setStationTab] = useState('tank-recon');
  const [clientTab, setClientTab] = useState('onboarding');
  const [brand, setBrand] = useState(cachedWorkspace.brand || INITIAL_BRAND_SETTINGS);
  const [tanks, setTanks] = useState(cachedWorkspace.tanks || INITIAL_TANKS);
  const [vehicles, setVehicles] = useState(cachedWorkspace.vehicles || INITIAL_VEHICLES);
  const [fuelEntries, setFuelEntries] = useState(cachedWorkspace.fuelEntries || INITIAL_FUEL_ENTRIES);
  const [lpos, setLpos] = useState(cachedWorkspace.lpos || INITIAL_LPOS);
  const [disputes, setDisputes] = useState(cachedWorkspace.disputes || INITIAL_DISPUTES);
  const [deliveries, setDeliveries] = useState(cachedWorkspace.deliveries || INITIAL_DELIVERIES);
  const [statements, setStatements] = useState(cachedWorkspace.statements || INITIAL_STATEMENTS);
  const [creditLimit] = useState(2000000);
  const [outstandingBalance, setOutstandingBalance] = useState(
    typeof cachedWorkspace.outstandingBalance === 'number'
      ? cachedWorkspace.outstandingBalance
      : 1170000
  );
  const [toastMessage, setToastMessage] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [stationAuth, setStationAuth] = useState(INITIAL_STATION_AUTH);
  const [etimsConfig, setEtimsConfig] = useState(INITIAL_ETIMS_CONFIG);
  const [pumps, setPumps] = useState(cachedWorkspace.pumps || INITIAL_PUMPS);
  const [bankMatches, setBankMatches] = useState(cachedWorkspace.bankMatches || INITIAL_BANK_MATCHES);
  const [mpesaCallbacks, setMpesaCallbacks] = useState(cachedWorkspace.mpesaCallbacks || []);
  const [paymentReceipts, setPaymentReceipts] = useState(
    Array.isArray(cachedWorkspace.paymentReceipts) ? cachedWorkspace.paymentReceipts : []
  );
  const [notifications, setNotifications] = useState(
    Array.isArray(cachedWorkspace.notifications) ? cachedWorkspace.notifications : []
  );
  const [apiOnline, setApiOnline] = useState(() => navigator.onLine);
  const [cacheAvailable, setCacheAvailable] = useState(true);

  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;

    apiClient.getWorkspace().then((data) => {
      if (!active) return;
      if (!data) {
        if (!navigator.onLine) setApiOnline(false);
        return;
      }
      setApiOnline(true);
      if (data.brand) setBrand(data.brand);
      if (data.tanks) setTanks(data.tanks);
      if (data.vehicles) setVehicles(data.vehicles);
      if (data.lpos) setLpos(data.lpos);
      if (data.fuelEntries) setFuelEntries(data.fuelEntries);
      if (data.deliveries) setDeliveries(data.deliveries);
      if (data.disputes) setDisputes(data.disputes);
      if (data.statements) setStatements(data.statements);
      if (typeof data.outstandingBalance === 'number') {
        setOutstandingBalance(data.outstandingBalance);
      }
    });

    apiClient.getV2Workspace().then((data) => {
      if (!active) return;
      if (!data) {
        if (!navigator.onLine) setApiOnline(false);
        return;
      }
      setApiOnline(true);
      if (data.stationOwnerAuth) setStationAuth(data.stationOwnerAuth);
      if (data.etimsConfig) setEtimsConfig(data.etimsConfig);
      if (data.pumps) setPumps(data.pumps);
      if (data.bankMatches) setBankMatches(data.bankMatches);
      if (data.mpesaCallbacks) setMpesaCallbacks(data.mpesaCallbacks);
      if (data.lpos) setLpos(data.lpos);
      if (data.fuelEntries) setFuelEntries(data.fuelEntries);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleNetwork = () => setApiOnline(navigator.onLine);
    const handleApiStatus = (event) => {
      if (typeof event?.detail?.online === 'boolean') {
        setApiOnline(event.detail.online);
      }
    };
    window.addEventListener('online', handleNetwork);
    window.addEventListener('offline', handleNetwork);
    window.addEventListener('fuelguard-api-status', handleApiStatus);
    return () => {
      window.removeEventListener('online', handleNetwork);
      window.removeEventListener('offline', handleNetwork);
      window.removeEventListener('fuelguard-api-status', handleApiStatus);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({
          brand,
          tanks,
          vehicles,
          fuelEntries,
          lpos,
          disputes,
          deliveries,
          statements,
          outstandingBalance,
          pumps,
          bankMatches,
          mpesaCallbacks,
          notifications,
        })
      );
      setCacheAvailable(true);
    } catch (error) {
      console.warn('[FuelGuard] Workspace cache could not be saved:', error);
      setCacheAvailable(false);
    }
  }, [
    brand,
    tanks,
    vehicles,
    fuelEntries,
    lpos,
    disputes,
    deliveries,
    statements,
    outstandingBalance,
    pumps,
    bankMatches,
    mpesaCallbacks,
    notifications,
    paymentReceipts,
  ]);

  const submitPaymentReceipt = (receipt) => {
    const entry = {
      id: `RCPT-${Date.now()}`,
      clientName: receipt.clientName || brand.clientName,
      date: receipt.date || formatDisplayDate(),
      bankRef: String(receipt.bankRef || '').trim().toUpperCase(),
      amount: Number(receipt.amount || 0),
      fileName: receipt.fileName || '',
      status: 'Uploaded',
    };
    setPaymentReceipts((prev) => [entry, ...prev]);
    showToast(`Receipt ${entry.bankRef || entry.id} uploaded for ${entry.clientName}.`);
    return entry;
  };

  const recordCashPayment = async ({ truckPlate, driver = 'Walk-in Cash', grade = 'Diesel', liters, rate = DEFAULT_RATE_KES, pump = 'Pump 1', lpoId = '' }) => {
    const cleanLiters = Number(liters || 0);
    const cleanRate = Number(rate || DEFAULT_RATE_KES);
    const totalCash = Math.round(cleanLiters * cleanRate);
    if (!Number.isFinite(cleanLiters) || cleanLiters <= 0 || totalCash <= 0) {
      showToast('Enter valid liters and rate for the cash sale.');
      return;
    }
    const now = new Date();
    const cashRef = `CASH-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${String(fuelEntries.length + 1).padStart(3, '0')}`;
    const plateUpper = String(truckPlate || 'CASH-SALE').trim().toUpperCase();

    const entry = {
      id: cashRef,
      date: formatDisplayDate(now),
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      truckPlate: plateUpper,
      driver,
      pump,
      grade,
      liters: cleanLiters,
      rate: cleanRate,
      contractRate: cleanRate,
      totalValue: totalCash,
      lpoNumber: lpoId || 'CASH',
      invoiceNumber: cashRef,
      clientName: 'Paid in Cash',
      paymentMethod: 'Cash',
      paidInCash: true,
      kraVerified: true,
      creditNoteNumber: null,
    };

    setFuelEntries((prev) => [entry, ...prev]);
    setTanks((prev) =>
      prev.map((t) => {
        if (
          (String(grade).includes('Diesel') && t.id === 'TANK-1') ||
          (String(grade).includes('Petrol') && t.id === 'TANK-2')
        ) {
          return { ...t, currentLiters: Math.max(0, Number(t.currentLiters || 0) - cleanLiters) };
        }
        return t;
      })
    );
    if (lpoId) {
      setLpos((prev) =>
        prev.map((l) => (l.id === lpoId ? { ...l, status: 'Dispensed (Paid in Cash)' } : l))
      );
    }
    await pushNotification(
      buildFuelingCompleteNotification({
        ...entry,
        totalValue: totalCash,
      })
    );
    showToast(`Cash payment recorded: KES ${totalCash.toLocaleString()} (${cleanLiters} L • ${plateUpper}).`);
    return entry;
  };

  const getVehicleLpoLimit = (plate) => {
    const clean = String(plate || "").trim().toUpperCase();
    if (!clean) return 0;
    const matchingLpos = lpos.filter(
      (l) => String(l.truckPlate || "").trim().toUpperCase() === clean
    );
    if (!matchingLpos.length) return 0;
    const activeLpo =
      matchingLpos.find(
        (l) =>
          String(l.status || "").toLowerCase() !== "dispensed & invoiced" &&
          !String(l.status || "").toLowerCase().includes("cash")
      ) || matchingLpos[0];
    return Number(activeLpo.authorizedLiters || 0);
  };

  const hasUnreconciledEntries = (plate) => {
    const clean = String(plate || "").trim().toUpperCase();
    if (!clean) return false;
    const plateCompact = clean.replace(/\s+/g, "");

    const openFuel = fuelEntries.some((f) => {
      const fPlate = String(f.truckPlate || "").trim().toUpperCase();
      if (fPlate !== clean) return false;
      const isCredit = Boolean(f.lpoNumber && String(f.lpoNumber).trim() !== "" && f.lpoNumber !== "CASH");
      const isCash = Boolean(f.paidInCash || f.paymentMethod === "Cash");
      const hasMpesa = (mpesaCallbacks || []).some((cb) =>
        String(cb.accountRef || "").toUpperCase().replace(/\s+/g, "").includes(plateCompact)
      );
      return !isCredit && !isCash && !hasMpesa;
    });

    const openDispute = disputes.some(
      (d) =>
        String(d.truckPlate || "").trim().toUpperCase() === clean &&
        !["Resolved", "Declined"].includes(String(d.status || ""))
    );

    const openBank = (bankMatches || []).some((b) => {
      const text = `${b.depositorName || ""} ${b.bankRef || ""} ${b.proposedClient || ""}`.toUpperCase();
      return text.includes(clean) && !["Confirmed & Posted", "Acknowledged", "Other Expense"].includes(String(b.status || ""));
    });

    return openFuel || openDispute || openBank;
  };

  const deleteVehicle = (plate) => {
    const clean = String(plate || "").trim().toUpperCase();
    if (!clean) return false;
    if (hasUnreconciledEntries(clean)) {
      showToast(`Cannot delete ${clean}: vehicle has an unreconciled entry.`);
      return false;
    }
    setVehicles((prev) => prev.filter((v) => String(v.plate || "").trim().toUpperCase() !== clean));
    showToast(`Vehicle ${clean} removed from fleet.`);
    return true;
  };

  const showToast = (msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3500);
  };

  const pushNotification = async (event) => {
    if (!event) return;
    setNotifications((prev) => [event, ...prev]);
    dispatchBrowserNotification(event.title, event.message);
    await sendBackendNotification(event);
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const updateBrand = async (draft) => {
    setBrand(draft);
    await apiClient.updateBrand(draft);
    showToast('Brand theme and operational thresholds saved across portals.');
  };

  const activateClientOnboarding = async ({ clientName, kraPin, twoFactorCode }) => {
    const updatedBrand = {
      ...brand,
      clientName,
      clientPin: kraPin,
      onboarded: true,
      twoFactorEnabled: true,
    };
    setBrand(updatedBrand);
    await apiClient.activateOnboarding({ clientName, kraPin, twoFactorCode });
    showToast(`Fleet Client ${clientName} activated with 2FA security.`);
  };

  const raiseDispute = async (newDispute) => {
    const id = `DISP-0${414 + disputes.length}`;
    const entry = {
      id,
      dateRaised: formatDisplayDate(),
      clientName: brand.clientName,
      status: 'Under Review',
      actionTaken: 'Reviewing terms',
      etimsStatus: 'Pending Approval',
      creditNoteNumber: null,
      ...newDispute,
    };
    setDisputes((prev) => [entry, ...prev]);
    await apiClient.createDispute(entry);
    await pushNotification(
      buildDiscrepancyNotification({
        refId: id,
        title: `Client Dispute • ${id} (${entry.truckPlate || ''})`,
        message: `${entry.clientName} raised ${entry.category} for KES ${Number(
          entry.disputedAmount || 0
        ).toLocaleString()} on ${entry.fuelEntryId || entry.lpoRef}.`,
        severity: 'warning',
      })
    );
    showToast(`Dispute ${id} submitted to Station Billing Desk.`);
  };

  const resolveDispute = async (disputeId, approved) => {
    const cnNumber = `CN-2026-0${413 + disputes.length}`;
    const target = disputes.find((d) => d.id === disputeId);
    const approvedAmount = approved ? Number(target?.disputedAmount || 0) : 0;

    setDisputes((prev) =>
      prev.map((d) => {
        if (d.id !== disputeId) return d;
        if (approved) {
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
      })
    );

    if (approved && approvedAmount > 0) {
      setOutstandingBalance((prevBal) => {
        const nextBal = Math.max(0, Number(prevBal || 0) - approvedAmount);
        setStatements((prevStmts) => [
          {
            id: `STMT-${Date.now()}`,
            date: formatDisplayDate(),
            docRef: cnNumber,
            lpoRef: disputeId,
            type: 'Credit Note',
            description: `Approved KRA eTIMS Credit Note (${disputeId})`,
            debit: 0,
            credit: approvedAmount,
            balance: nextBal,
            status: 'Applied',
          },
          ...prevStmts,
        ]);
        return nextBal;
      });
      showToast(`Credit Note ${cnNumber} signed & registered on KRA eTIMS.`);
    } else {
      showToast(`Dispute ${disputeId} marked as Declined.`);
    }

    await apiClient.resolveDispute(disputeId, approved);
  };

  const createLpo = async (lpoData) => {
    const id = `eLPO-2026-${9422 + lpos.length}`;
    const liters = Number(lpoData.authorizedLiters || 0);
    const rate = Number(lpoData.rate || DEFAULT_RATE_KES);
    const newLpo = {
      id,
      clientName: lpoData.clientName || brand.clientName,
      kraPin: lpoData.kraPin || brand.clientPin,
      truckPlate: String(lpoData.truckPlate || '').toUpperCase(),
      driver: lpoData.driver,
      grade: lpoData.grade,
      authorizedLiters: liters,
      rate,
      totalValue: liters * rate,
      validity: 'Valid for 14 Days',
      status: 'Approved & Ready for Dispatch',
      route: lpoData.route || 'Nairobi - Mombasa transit fueling',
      createdAt: formatDisplayDate(),
    };
    setLpos((prev) => [newLpo, ...prev]);
    await apiClient.createLpo(newLpo);
    await pushNotification(buildNewLpoNotification(newLpo));
    showToast(`Electronic LPO ${id} generated & synced to Station Forecourt.`);
    return newLpo;
  };

  const authorizeDispense = async (lpoId, pump = 'Pump 1') => {
    const targetLpo = lpos.find((l) => l.id === lpoId);
    if (!targetLpo) return;

    const now = new Date();
    const compactDate = now.toISOString().slice(0, 10).replace(/-/g, '');
    const newFuelId = `FUEL-2026-0${882 + fuelEntries.length}`;
    const newInvoiceId = `TSCT-01-${compactDate}-00${43 + fuelEntries.length}`;
    const latestTruckLpo = lpos.find(
      (l) => String(l.truckPlate || "").trim().toUpperCase() === String(targetLpo.truckPlate || "").trim().toUpperCase()
    );
    const effectiveLpoLimit = Number((latestTruckLpo || targetLpo).authorizedLiters || 0);
    const liters = Math.min(Number(targetLpo.authorizedLiters || 0), effectiveLpoLimit);
    const rate = Number(targetLpo.rate || DEFAULT_RATE_KES);
    const totalValue = Number(targetLpo.totalValue || liters * rate);

    setLpos((prev) =>
      prev.map((l) => (l.id === lpoId ? { ...l, status: 'Dispensed & Invoiced' } : l))
    );

    setTanks((prev) =>
      prev.map((t) => {
        if (
          (String(targetLpo.grade || '').includes('Diesel') && t.id === 'TANK-1') ||
          (String(targetLpo.grade || '').includes('Petrol') && t.id === 'TANK-2')
        ) {
          return {
            ...t,
            currentLiters: Math.max(0, Number(t.currentLiters || 0) - liters),
          };
        }
        return t;
      })
    );

    const newEntry = {
      id: newFuelId,
      date: formatDisplayDate(now),
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      truckPlate: targetLpo.truckPlate,
      driver: targetLpo.driver,
      pump,
      grade: targetLpo.grade,
      liters,
      rate,
      contractRate: rate,
      totalValue,
      lpoNumber: targetLpo.id,
      invoiceNumber: newInvoiceId,
      clientName: targetLpo.clientName,
      kraVerified: true,
      creditNoteNumber: null,
    };

    setFuelEntries((prev) => [newEntry, ...prev]);
    setOutstandingBalance((b) => Number(b || 0) + totalValue);
    await apiClient.authorizeDispatch({ lpoId, pump });
    await pushNotification(buildFuelingCompleteNotification(newEntry));
    showToast(`Dispensed ${liters} L via ${pump} • eTIMS ${newInvoiceId} signed.`);
  };

  const reconcileDelivery = async (deliveryId, flagDispute = false) => {
    const targetDel = deliveries.find((d) => d.id === deliveryId);
    setDeliveries((prev) =>
      prev.map((d) =>
        d.id === deliveryId
          ? { ...d, status: flagDispute ? 'Shortage Disputed' : 'Reconciled' }
          : d
      )
    );
    await apiClient.reconcileDelivery(deliveryId, flagDispute);
    if (flagDispute) {
  const targetDel = deliveries.find((d) => d.id === deliveryId);
  await pushNotification(
    buildDiscrepancyNotification({
      refId: targetDel?.invoiceRef || deliveryId,
      title: `Tank Shortage Flagged • ${targetDel?.tankId || deliveryId}`,
      message: `${targetDel?.supplier || 'Supplier'} delivery ${
        targetDel?.invoiceRef || deliveryId
      } flagged with variance ${targetDel?.variance ?? ''} L.`,
      severity: 'warning',
    })
  );
}
    showToast(
      flagDispute
        ? 'Shortage claim logged and supplier notification queued.'
        : 'Delivery reconciled and locked to wet-stock ledger.'
    );
  };

  const verifyOwnerTemp = async (ownerEmail, tempPassword) => {
    const response = await apiClient.verifyTempAuth({ ownerEmail, tempPassword });
    const updated = response?.stationOwnerAuth || {
      ...stationAuth,
      ownerEmail,
      tempVerified: true,
      step: 2,
    };
    setStationAuth(updated);
    return updated;
  };

  const resetOwnerPassword = async (newPassword) => {
    const response = await apiClient.resetOwnerPassword({ newPassword });
    const updated = response?.stationOwnerAuth || {
      ...stationAuth,
      passwordUpdated: true,
      step: 3,
    };
    setStationAuth(updated);
    return updated;
  };

  const verifyOwner2FA = async (code) => {
    const response = await apiClient.verifyOwner2FA({ code });
    const updated = response?.stationOwnerAuth || {
      ...stationAuth,
      twoFactorVerified: true,
      step: 4,
    };
    setStationAuth(updated);
    return updated;
  };

  const saveEtimsOnboarding = async (draft) => {
    const nextConfig = { ...etimsConfig, ...draft, kraEnrolled: true, edgePaired: true };
    const response = await apiClient.updateEtimsConfig(nextConfig);
    setEtimsConfig(response?.etimsConfig || nextConfig);
    showToast('eTIMS and forecourt controller setup saved (demo configuration).');
  };

  const addTank = async (draft) => {
    const response = await apiClient.addTank(draft);
    if (response?.tanks) setTanks(response.tanks);
    else {
      const newTank = {
        ...draft,
        id: `TANK-${tanks.length + 1}`,
        currentLiters: Number(draft.currentLiters || 0),
        capacityLiters: Number(draft.capacityLiters || 0),
        status: 'Paired',
      };
      setTanks((previous) => [...previous, newTank]);
    }
    showToast(`${draft.name} paired to the ATG probe (demo).`);
  };

  const addPump = async (draft) => {
    const response = await apiClient.addPump(draft);
    if (response?.pumps) setPumps(response.pumps);
    else {
      const id = `PUMP-${String(pumps.length + 1).padStart(2, '0')}`;
      setPumps((previous) => [
        ...previous,
        {
          ...draft,
          id,
          label: `${id} • ${draft.nozzle} (${draft.grade})`,
          status: 'Idle / Ready',
          dispensedLiters: 0,
          targetLiters: 0,
          flowRateLpm: 0,
          totalValue: 0,
        },
      ]);
    }
    showToast('Pump/nozzle mapping saved (demo).');
  };

  const triggerPumpAction = async (pumpId, action, payload = {}) => {
    const response = await apiClient.pumpAction(pumpId, { action, ...payload });
    if (response?.pumps) {
      setPumps(response.pumps);
      if (response.fuelEntries) setFuelEntries(response.fuelEntries);
      if (response.lpos) setLpos(response.lpos);
      if (response.tanks) setTanks(response.tanks);
      if (response.fuelEntry) {
        setFuelEntries((previous) => [
          response.fuelEntry,
          ...previous.filter((entry) => entry.id !== response.fuelEntry.id),
        ]);
      }
    } else {
      setPumps((previous) =>
        previous.map((pump) => {
          if (pump.id !== pumpId) return pump;
          if (action === 'pause' || action === 'emergency_stop') {
            return {
              ...pump,
              status: action === 'pause' ? 'Paused • Nozzle Held' : 'EMERGENCY STOP LOCKED',
              flowRateLpm: 0,
            };
          }
          if (action === 'resume') return { ...pump, status: 'Dispensing Live', flowRateLpm: 42.5 };
          if (action === 'authorize') {
            return {
              ...pump,
              status: 'Authorized • Waiting for Hook',
              truckPlate: payload.truckPlate,
              lpoRef: payload.lpoRef,
              targetLiters: Number(payload.targetLiters || 0),
              dispensedLiters: 0,
              flowRateLpm: 0,
              totalValue: 0,
            };
          }
          if (action === 'start') {
            const target = Number(payload.targetLiters || pump.targetLiters || 420);
            const dispensed = Number((target * 0.65).toFixed(1));
            const unitRate = Number(payload.rate || pump.rate || DEFAULT_RATE_KES);
            return {
              ...pump,
              status: 'Dispensing Live',
              targetLiters: target,
              dispensedLiters: dispensed,
              flowRateLpm: 42.5,
              totalValue: Math.round(dispensed * unitRate),
            };
          }
          return pump;
        })
      );
    }
    if (action === 'complete') {
      if (typeof response?.outstandingBalance === 'number') {
        setOutstandingBalance(response.outstandingBalance);
      } else {
        const currentPump = pumps.find((pump) => pump.id === pumpId);
        if (currentPump) {
          const unitRate = Number(currentPump.rate || DEFAULT_RATE_KES);
          setOutstandingBalance(
            (balance) => Number(balance || 0) + Number(currentPump.targetLiters || 0) * unitRate
          );
        }
      }
      showToast('Dispense completed; demo eTIMS invoice marked signed.');
    } else {
      showToast(`Pump action applied: ${String(action || '').replace('_', ' ')}.`);
    }
  };

  const recordPayment = async (payment) => {
    const response = await apiClient.recordPayment(payment);
    if (response?.statements) {
      setStatements(response.statements);
    } else {
      const amount = Number(payment.amount || 0);
      setOutstandingBalance((prevBal) => {
        const nextBalance = Math.max(0, Number(prevBal || 0) - amount);
        setStatements((previous) => [
          {
            id: `STMT-${Date.now()}`,
            date: formatDisplayDate(),
            docRef: payment.reference || `PAY-${Date.now()}`,
            lpoRef: '—',
            type: payment.method === 'M-Pesa' ? 'M-Pesa Paybill' : 'Payment',
            description: `${payment.method} payment recorded`,
            debit: 0,
            credit: amount,
            balance: nextBalance,
            status: 'Reconciled',
          },
          ...previous,
        ]);
        return nextBalance;
      });
    }
    if (response && typeof response.outstandingBalance === 'number') {
      setOutstandingBalance(response.outstandingBalance);
    }
    showToast('Payment recorded and balance recalculated.');
  };

  const confirmBankMatches = async (ids, assignedClient) => {
    const response = await apiClient.confirmBankMatches({ ids, assignedClient });
    if (response?.bankMatches) {
      setBankMatches(response.bankMatches);
    } else {
      const total = bankMatches
        .filter((match) => ids.includes(match.id) && match.status !== 'Confirmed & Posted')
        .reduce((sum, match) => sum + Number(match.amount || 0), 0);
      setBankMatches((previous) =>
        previous.map((match) =>
          ids.includes(match.id)
            ? { ...match, proposedClient: assignedClient, status: 'Confirmed & Posted' }
            : match
        )
      );
      setOutstandingBalance((balance) => Math.max(0, Number(balance || 0) - total));
    }
    if (response?.statements) setStatements(response.statements);
    if (typeof response?.outstandingBalance === 'number') {
      setOutstandingBalance(response.outstandingBalance);
    }
    showToast('Selected statement matches confirmed and posted.');
  };

  const importBankStatement = async (transactions) => {
    const response = await apiClient.importBankStatement(transactions);
    if (response?.bankMatches) {
      setBankMatches(response.bankMatches);
      showToast(`${response.importedCount} statement transaction(s) imported for review.`);
    } else {
      const imported = transactions.map((transaction, index) => ({
        ...transaction,
        id: `IMP-${Date.now()}-${index}`,
        confidence: 32,
        proposedClient: '',
        rule: 'Manual review required',
        receiptStatus: 'Statement evidence available',
        status: 'Manual Review',
      }));
      setBankMatches((previous) => [...imported, ...previous]);
      showToast(`${imported.length} statement transaction(s) imported for review.`);
    }
  };

  const receiveMpesaCallback = async (payload) => {
    const response = await apiClient.mpesaCallback(payload);
    if (response?.mpesaCallbacks) setMpesaCallbacks(response.mpesaCallbacks);
    if (response?.pumps) setPumps(response.pumps);
    showToast(response?.callback?.matchStatus || 'M-Pesa callback received for review.');
  };

  const addVehicle = async (draft) => {
    const response = await apiClient.addVehicle(draft);
    if (response?.vehicles) {
      setVehicles(response.vehicles);
    } else {
      setVehicles((previous) => [
        ...previous,
        {
          ...draft,
          plate: String(draft.plate || '').trim().toUpperCase(),
          dailyLimit: Number(draft.dailyLimit || 0),
          usedToday: 0,
          status: 'Active',
        },
      ]);
    }
    showToast(`${String(draft.plate || '').trim().toUpperCase()} added to the authorized fleet.`);
  };

  return (
    <FuelGuardContext.Provider
      value={{
        activePortal,
        setActivePortal,
        stationTab,
        setStationTab,
        clientTab,
        setClientTab,
        brand,
        updateBrand,
        activateClientOnboarding,
        tanks,
        vehicles,
        fuelEntries,
        lpos,
        disputes,
        deliveries,
        statements,
        creditLimit,
        outstandingBalance,
        toastMessage,
        apiOnline,
        cacheAvailable,
        showToast,
        previewDoc,
        setPreviewDoc,
        stationAuth,
        verifyOwnerTemp,
        resetOwnerPassword,
        verifyOwner2FA,
        etimsConfig,
        saveEtimsOnboarding,
        pumps,
        addTank,
        addPump,
        triggerPumpAction,
        bankMatches,
        confirmBankMatches,
        importBankStatement,
        mpesaCallbacks,
        receiveMpesaCallback,
        recordPayment,
        addVehicle,
        raiseDispute,
        resolveDispute,
        createLpo,
        authorizeDispense,
        reconcileDelivery,
        notifications,
        unreadNotificationsCount,
        pushNotification,
        markAllNotificationsRead,
        paymentReceipts,
        submitPaymentReceipt,
        recordCashPayment,
    deleteVehicle,
    getVehicleLpoLimit,
    hasUnreconciledEntries,
  }}
    >
      {children}
    </FuelGuardContext.Provider>
  );
}

export const useFuelGuard = () => useContext(FuelGuardContext);