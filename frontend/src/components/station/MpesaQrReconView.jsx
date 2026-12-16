import React, { useMemo, useState } from 'react';
import {
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Fuel,
  ShieldCheck,
} from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

function buildQrCells(payloadText, size = 15) {
  let hash = 2166136261;
  for (let i = 0; i < payloadText.length; i += 1) {
    hash ^= payloadText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const cells = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const isCornerFinder =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      const isFinderBorder =
        isCornerFinder &&
        (r === 0 ||
          r === 2 ||
          r === size - 1 ||
          r === size - 3 ||
          c === 0 ||
          c === 2 ||
          c === size - 1 ||
          c === size - 3);
      const isFinderCenter =
        (r === 1 && c === 1) ||
        (r === 1 && c === size - 2) ||
        (r === size - 2 && c === 1);

      let dark = false;
      if (isCornerFinder) {
        dark = isFinderBorder || isFinderCenter;
      } else {
        const bit = (hash >>> ((r * size + c) % 24)) ^ ((r * 7 + c * 13) & 3);
        dark = (bit & 1) === 1;
      }
      cells.push({ r, c, dark });
    }
  }
  return cells;
}

function parseMinutesSinceMidnight(timeStr) {
  if (!timeStr) return null;
  const trimmed = String(timeStr).trim();
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (match24) {
    return Number(match24[1]) * 60 + Number(match24[2]);
  }
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hrs = Number(match12[1]) % 12;
    if (match12[3].toUpperCase() === 'PM') hrs += 12;
    return hrs * 60 + Number(match12[2]);
  }
  return null;
}

function isBulkCreditEntry(entry, lpos) {
  if (entry?.isBulkCredit === true || entry?.paymentTerms === 'Credit') return true;
  if (entry?.lpoNumber && String(entry.lpoNumber).trim() !== '') return true;
  if (lpos?.some((l) => l.id === entry?.lpoNumber || l.truckPlate === entry?.truckPlate)) {
    return true;
  }
  return false;
}

export default function MpesaQrReconView() {
  const {
    pumps,
    vehicles,
    fuelEntries,
    tanks,
    lpos,
    mpesaCallbacks,
    receiveMpesaCallback,
    recordPayment,
    brand,
    showToast,
  } = useFuelGuard();

  const [paymentMode, setPaymentMode] = useState('Till');
  const [tillNumber, setTillNumber] = useState('5291840');
  const [paybillNumber, setPaybillNumber] = useState('174379');
  const [windowMinutes, setWindowMinutes] = useState(30);
  const [selectedPump, setSelectedPump] = useState('Pump 1');
  const [plateOrAccount, setPlateOrAccount] = useState(vehicles[0]?.plate || 'KDA 111A');
  const [amountKes, setAmountKes] = useState('10000');
  const [simRef, setSimRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedIds, setConfirmedIds] = useState({});
  const [enrolledMpesa, setEnrolledMpesa] = useState({
    mode: 'Till',
    tillNumber: '5291840',
    paybillNumber: '174379',
    accountPrefix: 'PUMP',
  });

  const cleanPlate = String(plateOrAccount || 'WALKIN')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
  const pumpNum = String(selectedPump).replace(/\D/g, '') || '1';
  const accountRef = `${enrolledMpesa.accountPrefix || 'PUMP'}${pumpNum}-${cleanPlate}`;
  const numericAmount = Math.max(0, Number(amountKes || 0));

  const qrPayload = useMemo(() => {
    const channel = paymentMode === 'Till' ? `TILL:${tillNumber}` : `PAYBILL:${paybillNumber}`;
    return `MPESA|${channel}|ACC:${accountRef}|AMT:${numericAmount}|STN:${brand?.stationId || 'STN-001'}`;
  }, [paymentMode, tillNumber, paybillNumber, accountRef, numericAmount, brand?.stationId]);

  const qrCells = useMemo(() => buildQrCells(qrPayload, 15), [qrPayload]);

  const mpesaPayments = useMemo(
    () =>
      (mpesaCallbacks || []).map((cb, idx) => ({
        id: cb.id || `CB-${idx}`,
        date: cb.date || new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        time: cb.time || cb.timestamp || 'Just now',
        mpesaRef: cb.mpesaRef || `MPESA-${idx + 1}`,
        accountRef: cb.accountRef || '',
        amount: Number(cb.amount || 0),
      })),
    [mpesaCallbacks]
  );

  const reconRows = useMemo(() => {
    const usedPaymentIds = new Set();

    const dispenseRows = fuelEntries.map((entry, idx) => {
      const bulkCredit = isBulkCreditEntry(entry, lpos);
      const dispensedKes = Number(entry.totalValue || 0);
      const entryMins = parseMinutesSinceMidnight(entry.time);
      const cleanEntryPlate = String(entry.truckPlate || '')
        .toUpperCase()
        .replace(/\s+/g, '');

      if (bulkCredit) {
        return {
          rowId: entry.id || `DISP-${idx}`,
          plate: entry.truckPlate || 'Bulk Fleet',
          pump: entry.pump || 'Pump 1',
          grade: entry.grade || 'Diesel',
          dispensedDate: entry.date || '—',
          dispensedTime: entry.time || '—',
          paidDate: '—',
          paidTime: '—',
          dispensedLiters: Number(entry.liters || 0),
          dispensedKes,
          mpesaKes: 0,
          mpesaRef: 'Bulk Credit',
          matchReason: 'Bulk client credit account (deferred settlement)',
          status: 'Bulk Credit Account',
          canConfirm: false,
        };
      }

      let bestMatch = null;
      let bestScore = Infinity;

      for (const pay of mpesaPayments) {
        if (usedPaymentIds.has(pay.id)) continue;
        const amountDiff = Math.abs(Number(pay.amount || 0) - dispensedKes);
        const amountWithinTolerance = amountDiff <= Math.max(5, dispensedKes * 0.02);
        const payMins = parseMinutesSinceMidnight(pay.time);
        const timeDiff =
          entryMins !== null && payMins !== null ? Math.abs(payMins - entryMins) : 0;
        const withinWindow =
          entryMins === null || payMins === null || timeDiff <= Number(windowMinutes || 30);
        const accUpper = String(pay.accountRef || '').toUpperCase();
        const plateHint = cleanEntryPlate && accUpper.includes(cleanEntryPlate);

        if (amountWithinTolerance && withinWindow) {
          const score = amountDiff + timeDiff * 10 - (plateHint ? 500 : 0);
          if (score < bestScore) {
            bestScore = score;
            bestMatch = { pay, timeDiff, amountDiff, plateHint };
          }
        }
      }

      if (bestMatch) {
        usedPaymentIds.add(bestMatch.pay.id);
        const rowId = `${entry.id || idx}__${bestMatch.pay.id}`;
        const isConfirmed = Boolean(confirmedIds[rowId]);
        return {
          rowId,
          plate: entry.truckPlate || bestMatch.pay.accountRef || 'Walk-in',
          pump: entry.pump || 'Pump 1',
          grade: entry.grade || 'Diesel',
          dispensedDate: entry.date || '—',
          dispensedTime: entry.time || '—',
          paidDate: bestMatch.pay.date,
          paidTime: bestMatch.pay.time,
          dispensedLiters: Number(entry.liters || 0),
          dispensedKes,
          mpesaKes: Number(bestMatch.pay.amount || 0),
          mpesaRef: bestMatch.pay.mpesaRef,
          matchReason: `Auto-matched by amount & time (${bestMatch.timeDiff}m apart)`,
          status: isConfirmed ? 'Confirmed' : 'Auto-Matched (Awaiting Confirm)',
          canConfirm: true,
        };
      }

      const rowId = entry.id || `DISP-${idx}`;
      const isConfirmed = Boolean(confirmedIds[rowId]);
      return {
        rowId,
        plate: entry.truckPlate || 'Walk-in',
        pump: entry.pump || 'Pump 1',
        grade: entry.grade || 'Diesel',
        dispensedDate: entry.date || '—',
        dispensedTime: entry.time || '—',
        paidDate: '—',
        paidTime: '—',
        dispensedLiters: Number(entry.liters || 0),
        dispensedKes,
        mpesaKes: 0,
        mpesaRef: 'Unmatched',
        matchReason: 'Pay-at-fueling entry with no matching M-Pesa in time window',
        status: isConfirmed ? 'Confirmed' : 'Unmatched (Awaiting Confirm)',
        canConfirm: true,
      };
    });

    const extraPayments = mpesaPayments
      .filter((pay) => !usedPaymentIds.has(pay.id))
      .map((pay) => {
        const rowId = pay.id;
        const isConfirmed = Boolean(confirmedIds[rowId]);
        return {
          rowId,
          plate: pay.accountRef || 'M-Pesa Receipt',
          pump: '—',
          grade: '—',
          dispensedDate: '—',
          dispensedTime: '—',
          paidDate: pay.date,
          paidTime: pay.time,
          dispensedLiters: 0,
          dispensedKes: 0,
          mpesaKes: Number(pay.amount || 0),
          mpesaRef: pay.mpesaRef,
          matchReason: 'M-Pesa payment received; awaiting matching dispense',
          status: isConfirmed ? 'Confirmed' : 'Unmatched (Awaiting Confirm)',
          canConfirm: true,
        };
      });

    return [...dispenseRows, ...extraPayments];
  }, [fuelEntries, lpos, mpesaPayments, windowMinutes, confirmedIds]);

  const autoMatchedCount = useMemo(
    () => reconRows.filter((r) => r.status === 'Auto-Matched (Awaiting Confirm)').length,
    [reconRows]
  );

  const totalMpesaCollected = useMemo(
    () => mpesaPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [mpesaPayments]
  );

  const totalTankVolume = useMemo(
    () => tanks.reduce((sum, t) => sum + Number(t.currentLiters || 0), 0),
    [tanks]
  );

  const handleSaveEnrollment = (e) => {
    e.preventDefault();
    setPaymentMode(enrolledMpesa.mode);
    setTillNumber(enrolledMpesa.tillNumber.trim());
    setPaybillNumber(enrolledMpesa.paybillNumber.trim());
    showToast(
      `Enrolled M-Pesa ${enrolledMpesa.mode}: ${
        enrolledMpesa.mode === 'Till' ? enrolledMpesa.tillNumber : enrolledMpesa.paybillNumber
      }`
    );
  };

  const handleSimulatePayment = async (e) => {
    e.preventDefault();
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      showToast('Enter a valid M-Pesa amount greater than zero.');
      return;
    }
    setSubmitting(true);
    try {
      const now = new Date();
      const refCode =
        simRef.trim().toUpperCase() || `QK${Math.floor(100000 + Math.random() * 900000)}`;
      await receiveMpesaCallback({
        mpesaRef: refCode,
        accountRef,
        amount: numericAmount,
        date: now.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        channel: paymentMode,
        shortCode: paymentMode === 'Till' ? tillNumber : paybillNumber,
      });
      await recordPayment({
        amount: numericAmount,
        method: 'M-Pesa',
        reference: `${refCode} (${accountRef})`,
      });
      setSimRef('');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleConfirmRow = (row) => {
    setConfirmedIds((prev) => {
      const nextVal = !prev[row.rowId];
      showToast(
        nextVal
          ? `Confirmed reconciliation for ${row.plate} (${row.mpesaRef}).`
          : `Unconfirmed reconciliation for ${row.plate}.`
      );
      return { ...prev, [row.rowId]: nextVal };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white">
            M-Pesa QR / Till Payment & Dispense Reconciliation
          </h1>
          <p className="text-xs text-slate-400">
            Auto-matches pay-at-fueling M-Pesa receipts by amount and timestamp while isolating
            bulk credit accounts.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label className="text-slate-400">Match Window (mins):</label>
          <input
            type="number"
            min="1"
            max="240"
            value={windowMinutes}
            onChange={(e) => setWindowMinutes(Math.max(1, Number(e.target.value || 30)))}
            className="w-20 rounded-lg border border-slate-700 bg-[#0d1626] px-2.5 py-1.5 text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Auto-Matched Awaiting Confirm</div>
          <div className="mt-1 text-xl font-bold text-sky-400">{autoMatchedCount}</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Total M-Pesa Collected</div>
          <div className="mt-1 text-xl font-bold text-emerald-400">
            KES {totalMpesaCollected.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Active Tank Stock</div>
          <div className="mt-1 text-xl font-bold text-white">
            {totalTankVolume.toLocaleString()} L
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSaveEnrollment}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-800 bg-[#0d1626] p-5 sm:grid-cols-4"
      >
        <label className="text-xs text-slate-300">
          Enrollment Type
          <select
            value={enrolledMpesa.mode}
            onChange={(e) => setEnrolledMpesa({ ...enrolledMpesa, mode: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          >
            <option value="Till">Buy Goods Till</option>
            <option value="Paybill">Paybill</option>
          </select>
        </label>
        <label className="text-xs text-slate-300">
          {enrolledMpesa.mode === 'Till' ? 'Your Till Number' : 'Your Paybill Number'}
          <input
            required
            value={
              enrolledMpesa.mode === 'Till' ? enrolledMpesa.tillNumber : enrolledMpesa.paybillNumber
            }
            onChange={(e) =>
              setEnrolledMpesa((prev) =>
                prev.mode === 'Till'
                  ? { ...prev, tillNumber: e.target.value }
                  : { ...prev, paybillNumber: e.target.value }
              )
            }
            placeholder={enrolledMpesa.mode === 'Till' ? 'e.g. 5291840' : 'e.g. 174379'}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          />
        </label>
        <label className="text-xs text-slate-300">
          Account Prefix
          <input
            value={enrolledMpesa.accountPrefix}
            onChange={(e) =>
              setEnrolledMpesa({ ...enrolledMpesa, accountPrefix: e.target.value.toUpperCase() })
            }
            placeholder="e.g. PUMP"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          />
        </label>
        <button
          type="submit"
          className="self-end rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
        >
          Enroll M-Pesa Details
        </button>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0d1626] p-5 lg:col-span-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Smartphone className="h-4 w-4 text-emerald-400" />
            <span>Pump M-Pesa Payment Prompt & Callback Simulator</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="text-xs text-slate-300">
              Channel
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
              >
                <option value="Till">Buy Goods Till</option>
                <option value="Paybill">Paybill + Account</option>
              </select>
            </label>

            <label className="text-xs text-slate-300">
              Pump
              <select
                value={selectedPump}
                onChange={(e) => setSelectedPump(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
              >
                {(pumps.length ? pumps : [{ id: 'P-1', grade: 'Diesel' }]).map((p, i) => {
                  const val = `Pump ${i + 1}`;
                  return (
                    <option key={p.id || val} value={val}>
                      {val} ({p.grade || 'Diesel'})
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="text-xs text-slate-300">
              Plate / Reference
              <input
                list="mpesa-plates-list"
                value={plateOrAccount}
                onChange={(e) => setPlateOrAccount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
              />
              <datalist id="mpesa-plates-list">
                {vehicles.map((v) => (
                  <option key={v.plate} value={v.plate} />
                ))}
              </datalist>
            </label>
          </div>

          <form
            onSubmit={handleSimulatePayment}
            className="grid grid-cols-1 gap-3 border-t border-slate-800 pt-4 sm:grid-cols-3"
          >
            <label className="text-xs text-slate-300">
              Amount (KES)
              <input
                type="number"
                min="1"
                step="1"
                required
                value={amountKes}
                onChange={(e) => setAmountKes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
              />
            </label>

            <label className="text-xs text-slate-300">
              M-Pesa Receipt Code
              <input
                value={simRef}
                onChange={(e) => setSimRef(e.target.value)}
                placeholder="Auto-generated if blank"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: brand?.primaryColor || '#1E3A8A' }}
              className="inline-flex items-center justify-center gap-1.5 self-end rounded-lg px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Recording…' : 'Record M-Pesa Payment'}
            </button>
          </form>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-[#0d1626] p-5 text-center">
          <div className="rounded-lg bg-emerald-600 py-1.5 text-xs font-bold tracking-wide text-white">
            LIPA NA M-PESA • {paymentMode.toUpperCase()}
          </div>
          <div className="mt-3 font-mono text-sm font-bold text-white">
            {paymentMode === 'Till' ? `TILL: ${tillNumber}` : `PAYBILL: ${paybillNumber}`}
          </div>
          <div className="mt-0.5 font-mono text-xs text-sky-300">ACCOUNT: {accountRef}</div>
          <div className="mt-1 text-xs font-semibold text-emerald-400">
            KES {numericAmount.toLocaleString()}
          </div>

          <div className="mx-auto my-3 flex h-36 w-36 items-center justify-center rounded-xl bg-white p-2">
            <svg viewBox="0 0 15 15" className="h-full w-full" aria-label="M-Pesa payment QR">
              {qrCells.map((cell) =>
                cell.dark ? (
                  <rect
                    key={`${cell.r}-${cell.c}`}
                    x={cell.c}
                    y={cell.r}
                    width="1"
                    height="1"
                    fill="#0f172a"
                  />
                ) : null
              )}
            </svg>
          </div>

          <div className="truncate font-mono text-[10px] text-slate-400">{qrPayload}</div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0d1626]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Fuel className="h-4 w-4 text-sky-400" />
            <span>Auto-Reconciliation Queue (Time, Date & Amount)</span>
          </div>
          <span className="text-xs text-slate-400">
            Click Confirm to finalize auto-matched or reviewed entries
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#08101c] text-slate-400">
              <tr>
                <th className="px-4 py-3">Vehicle / Ref</th>
                <th className="px-4 py-3">Dispensed Time</th>
                <th className="px-4 py-3">M-Pesa Paid Time</th>
                <th className="px-4 py-3 text-right">Dispensed</th>
                <th className="px-4 py-3 text-right">M-Pesa Paid</th>
                <th className="px-4 py-3">Status & Basis</th>
                <th className="px-4 py-3 text-right">Confirm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {reconRows.map((row) => {
                const isConfirmed = row.status === 'Confirmed';
                const isBulk = row.status === 'Bulk Credit Account';
                return (
                  <tr key={row.rowId} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold text-white">{row.plate}</div>
                      <div className="text-[11px] text-slate-400">{row.mpesaRef}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{row.dispensedDate}</div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {row.dispensedTime}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{row.paidDate}</div>
                      <div className="font-mono text-[11px] text-slate-400">{row.paidTime}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-semibold text-white">
                        KES {row.dispensedKes.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-400">{row.dispensedLiters} L</div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-400">
                      KES {row.mpesaKes.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          isConfirmed
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : isBulk
                            ? 'bg-indigo-500/15 text-indigo-300'
                            : row.status.startsWith('Auto-Matched')
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {isConfirmed ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : isBulk ? (
                          <ShieldCheck className="h-3 w-3" />
                        ) : (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        {row.status}
                      </span>
                      <div className="mt-1 text-[11px] text-slate-400">{row.matchReason}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {row.canConfirm ? (
                        <button
                          type="button"
                          onClick={() => toggleConfirmRow(row)}
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                            isConfirmed
                              ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                              : 'bg-emerald-600 text-white hover:bg-emerald-500'
                          }`}
                        >
                          <RefreshCw className="h-3 w-3" />
                          {isConfirmed ? 'Confirmed' : 'Confirm'}
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-500">Credit Ledger</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
