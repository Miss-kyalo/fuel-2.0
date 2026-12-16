import React, { createContext, useContext, useState, useEffect } from 'react';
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

const FuelGuardContext = createContext(null);

export function FuelGuardProvider({ children }) {
  const [activePortal, setActivePortal] = useState('station');
  const [stationTab, setStationTab] = useState('tank-recon');
  const [clientTab, setClientTab] = useState('onboarding');
  const [brand, setBrand] = useState(INITIAL_BRAND_SETTINGS);
  const [tanks, setTanks] = useState(INITIAL_TANKS);
  const [vehicles, setVehicles] = useState(INITIAL_VEHICLES);
  const [fuelEntries, setFuelEntries] = useState(INITIAL_FUEL_ENTRIES);
  const [lpos, setLpos] = useState(INITIAL_LPOS);
  const [disputes, setDisputes] = useState(INITIAL_DISPUTES);
  const [deliveries, setDeliveries] = useState(INITIAL_DELIVERIES);
  const [statements, setStatements] = useState(INITIAL_STATEMENTS);
  const [creditLimit] = useState(2000000);
  const [outstandingBalance, setOutstandingBalance] = useState(1170000);
  const [toastMessage, setToastMessage] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [stationAuth, setStationAuth] = useState(INITIAL_STATION_AUTH);
  const [etimsConfig, setEtimsConfig] = useState(INITIAL_ETIMS_CONFIG);
  const [pumps, setPumps] = useState(INITIAL_PUMPS);
  const [bankMatches, setBankMatches] = useState(INITIAL_BANK_MATCHES);
  const [mpesaCallbacks, setMpesaCallbacks] = useState([]);

  useEffect(() => {
    apiClient.getWorkspace().then((data) => {
      if (!data) return;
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
      if (!data) return;
      if (data.stationOwnerAuth) setStationAuth(data.stationOwnerAuth);
      if (data.etimsConfig) setEtimsConfig(data.etimsConfig);
      if (data.pumps) setPumps(data.pumps);
      if (data.bankMatches) setBankMatches(data.bankMatches);
      if (data.mpesaCallbacks) setMpesaCallbacks(data.mpesaCallbacks);
      if (data.lpos) setLpos(data.lpos);
      if (data.fuelEntries) setFuelEntries(data.fuelEntries);
    });
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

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
      dateRaised: '16 Dec 2026',
      clientName: brand.clientName,
      status: 'Under Review',
      actionTaken: 'Reviewing terms',
      etimsStatus: 'Pending Approval',
      creditNoteNumber: null,
      ...newDispute,
    };
    setDisputes((prev) => [entry, ...prev]);
    await apiClient.createDispute(entry);
    showToast(`Dispute ${id} submitted to Station Billing Desk.`);
  };

  const resolveDispute = async (disputeId, approved) => {
    const cnNumber = `CN-2026-0${413 + disputes.length}`;
    let approvedAmount = 0;

    setDisputes((prev) =>
      prev.map((d) => {
        if (d.id !== disputeId) return d;
        if (approved) {
          approvedAmount = d.disputedAmount;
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
      const nextBal = Math.max(0, outstandingBalance - approvedAmount);
      setOutstandingBalance(nextBal);
      setStatements((prev) => [
        {
          id: `STMT-${Date.now()}`,
          date: '16 Dec 2026',
          docRef: cnNumber,
          lpoRef: disputeId,
          type: 'Credit Note',
          description: `Approved KRA eTIMS Credit Note (${disputeId})`,
          debit: 0,
          credit: approvedAmount,
          balance: nextBal,
          status: 'Applied',
        },
        ...prev,
      ]);
      showToast(`Credit Note ${cnNumber} signed & registered on KRA eTIMS.`);
    } else {
      showToast(`Dispute ${disputeId} marked as Declined.`);
    }

    await apiClient.resolveDispute(disputeId, approved);
  };

  const createLpo = async (lpoData) => {
    const id = `eLPO-2026-${9422 + lpos.length}`;
    const newLpo = {
      id,
      clientName: lpoData.clientName || brand.clientName,
      kraPin: lpoData.kraPin || brand.clientPin,
      truckPlate: lpoData.truckPlate.toUpperCase(),
      driver: lpoData.driver,
      grade: lpoData.grade,
      authorizedLiters: Number(lpoData.authorizedLiters),
      rate: Number(lpoData.rate),
      totalValue: Number(lpoData.authorizedLiters) * Number(lpoData.rate),
      validity: 'Valid for 14 Days (Until Dec 30, 2026)',
      status: 'Approved & Ready for Dispatch',
      route: lpoData.route || 'Nairobi - Mombasa transit fueling',
      createdAt: '16 Dec 2026',
    };
    setLpos((prev) => [newLpo, ...prev]);
    await apiClient.createLpo(newLpo);
    showToast(`Electronic LPO ${id} generated & synced to Station Forecourt.`);
    return newLpo;
  };

  const authorizeDispense = async (lpoId, pump = 'Pump 1') => {
    const targetLpo = lpos.find((l) => l.id === lpoId);
    if (!targetLpo) return;

    const newFuelId = `FUEL-2026-0${882 + fuelEntries.length}`;
    const newInvoiceId = `TSCT-01-20261216-00${43 + fuelEntries.length}`;

    setLpos((prev) =>
      prev.map((l) => (l.id === lpoId ? { ...l, status: 'Dispensed & Invoiced' } : l))
    );

    setTanks((prev) =>
      prev.map((t) => {
        if (
          (targetLpo.grade.includes('Diesel') && t.id === 'TANK-1') ||
          (targetLpo.grade.includes('Petrol') && t.id === 'TANK-2')
        ) {
          return {
            ...t,
            currentLiters: Math.max(0, t.currentLiters - targetLpo.authorizedLiters),
          };
        }
        return t;
      })
    );

    const newEntry = {
      id: newFuelId,
      date: '16 Dec 2026',
      time: '07:19 AM',
      truckPlate: targetLpo.truckPlate,
      driver: targetLpo.driver,
      pump,
      grade: targetLpo.grade,
      liters: targetLpo.authorizedLiters,
      rate: targetLpo.rate,
      contractRate: targetLpo.rate,
      totalValue: targetLpo.totalValue,
      lpoNumber: targetLpo.id,
      invoiceNumber: newInvoiceId,
      clientName: targetLpo.clientName,
      kraVerified: true,
      creditNoteNumber: null,
    };

    setFuelEntries((prev) => [newEntry, ...prev]);
    setOutstandingBalance((b) => b + targetLpo.totalValue);
    await apiClient.authorizeDispatch({ lpoId, pump });
    showToast(`Dispensed ${targetLpo.authorizedLiters} L via ${pump} • eTIMS ${newInvoiceId} signed.`);
  };

  const reconcileDelivery = async (deliveryId, flagDispute = false) => {
    setDeliveries((prev) =>
      prev.map((d) =>
        d.id === deliveryId
          ? { ...d, status: flagDispute ? 'Shortage Disputed' : 'Reconciled' }
          : d
      )
    );
    await apiClient.reconcileDelivery(deliveryId, flagDispute);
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
        capacityLiters: Number(draft.capacityLiters),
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
      if (response.fuelEntry) setFuelEntries((previous) => [
        response.fuelEntry,
        ...previous.filter((entry) => entry.id !== response.fuelEntry.id),
      ]);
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
              targetLiters: Number(payload.targetLiters),
              dispensedLiters: 0,
              flowRateLpm: 0,
              totalValue: 0,
            };
          }
          if (action === 'start') {
            const target = Number(payload.targetLiters || pump.targetLiters || 420);
            const dispensed = Number((target * 0.65).toFixed(1));
            return {
              ...pump,
              status: 'Dispensing Live',
              targetLiters: target,
              dispensedLiters: dispensed,
              flowRateLpm: 42.5,
              totalValue: Math.round(dispensed * 200),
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
        if (currentPump) setOutstandingBalance((balance) => balance + Number(currentPump.targetLiters || 0) * 200);
      }
      showToast('Dispense completed; demo eTIMS invoice marked signed.');
    } else {
      showToast(`Pump action applied: ${action.replace('_', ' ')}.`);
    }
  };

  const recordPayment = async (payment) => {
    const response = await apiClient.recordPayment(payment);
    if (response?.statements) setStatements(response.statements);
    else {
      const amount = Number(payment.amount);
      const nextBalance = Math.max(0, outstandingBalance - amount);
      setStatements((previous) => [
        {
          id: `STMT-${Date.now()}`,
          date: new Date().toLocaleDateString('en-GB'),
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
      setOutstandingBalance(nextBalance);
    }
    if (response && typeof response.outstandingBalance === 'number') {
      setOutstandingBalance(response.outstandingBalance);
    }
    showToast('Payment recorded and balance recalculated.');
  };

  const confirmBankMatches = async (ids, assignedClient) => {
    const response = await apiClient.confirmBankMatches({ ids, assignedClient });
    if (response?.bankMatches) setBankMatches(response.bankMatches);
    else {
      const total = bankMatches
        .filter((match) => ids.includes(match.id) && match.status !== 'Confirmed & Posted')
        .reduce((sum, match) => sum + match.amount, 0);
      setBankMatches((previous) => previous.map((match) =>
        ids.includes(match.id)
          ? { ...match, proposedClient: assignedClient, status: 'Confirmed & Posted' }
          : match
      ));
      setOutstandingBalance((balance) => Math.max(0, balance - total));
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
    if (response?.vehicles) setVehicles(response.vehicles);
    else {
      setVehicles((previous) => [
        ...previous,
        {
          ...draft,
          plate: draft.plate.trim().toUpperCase(),
          dailyLimit: Number(draft.dailyLimit),
          usedToday: 0,
          status: 'Active',
        },
      ]);
    }
    showToast(`${draft.plate.toUpperCase()} added to the authorized fleet.`);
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
      }}
    >
      {children}
    </FuelGuardContext.Provider>
  );
}

export const useFuelGuard = () => useContext(FuelGuardContext);
