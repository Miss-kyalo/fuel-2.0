import React, { useMemo, useState } from 'react';
import {
  Search,
  ShieldCheck,
  Banknote,
  Fuel,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function AttendantPortal() {
  const {
    lpos,
    pumps,
    fuelEntries,
    authorizeDispense,
    recordCashPayment,
    brand,
    setPreviewDoc,
    showToast,
  } = useFuelGuard();

  const [lookup, setLookup] = useState('');
  const [pumpChoice, setPumpChoice] = useState('Pump 1');
  const [cashReceivedByLpo, setCashReceivedByLpo] = useState({});

  const [cashPlate, setCashPlate] = useState('');
  const [cashDriver, setCashDriver] = useState('Walk-in Driver');
  const [cashGrade, setCashGrade] = useState('Diesel');
  const [cashLiters, setCashLiters] = useState('50');
  const [cashRate, setCashRate] = useState('200');
  const [cashLpoRef, setCashLpoRef] = useState('');
  const [savingCash, setSavingCash] = useState(false);

  const query = lookup.trim().toLowerCase();

  const visibleLpos = useMemo(() => {
    if (!query) return lpos;
    return lpos.filter((lpo) =>
      [lpo.id, lpo.truckPlate, lpo.driver, lpo.clientName, lpo.status].some((v) =>
        (typeof (v || '') === 'symbol' ? '' : String(v || '')).toLowerCase().includes(query)
      )
    );
  }, [lpos, query]);

  const cashSales = useMemo(
    () =>
      fuelEntries.filter(
        (entry) =>
          entry.paidInCash ||
          entry.paymentMethod === 'Cash' ||
          (typeof (entry.id || '') === 'symbol' ? '' : String(entry.id || '')).startsWith('CASH-')
      ),
    [fuelEntries]
  );

  const todayCashKes = useMemo(() => {
    const todayStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    return cashSales
      .filter((item) => !item.date || item.date === todayStr)
      .reduce((sum, item) => sum + Number(item.totalValue || 0), 0);
  }, [cashSales]);

  const toggleLpoCashReceived = (lpo) => {
    setCashReceivedByLpo((prev) => {
      const next = !prev[lpo.id];
      showToast(
        next
          ? `Marked cash received for LPO ${lpo.id} (${lpo.truckPlate}).`
          : `Unmarked cash received for LPO ${lpo.id}.`
      );
      return { ...prev, [lpo.id]: next };
    });
  };

  const handleCashSubmit = async (e) => {
    e.preventDefault();
    setSavingCash(true);
    try {
      await recordCashPayment({
        truckPlate: cashPlate || 'CASH-SALE',
        driver: cashDriver,
        grade: cashGrade,
        liters: Number(cashLiters),
        rate: Number(cashRate),
        pump: pumpChoice,
        lpoId: cashLpoRef.trim(),
      });
      setCashPlate('');
      setCashLpoRef('');
    } finally {
      setSavingCash(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white">Attendant Companion</h1>
          <p className="text-xs text-slate-400">
            Check LPOs, indicate if cash was received, and record paid-in-cash fuel sales.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 px-3.5 py-2 text-emerald-300">
            Today&apos;s Cash: <strong className="text-white">KES {todayCashKes.toLocaleString()}</strong>
          </div>
          <select
            value={pumpChoice}
            onChange={(e) => setPumpChoice(e.target.value)}
            className="rounded-xl border border-slate-700 bg-[#0d1626] px-3 py-2 text-white"
          >
            {(pumps.length ? pumps : [{ id: 'P-1', grade: 'Diesel' }]).map((p, idx) => {
              const label = `Pump ${idx + 1}`;
              return (
                <option key={p.id || label} value={label}>
                  {label} ({p.grade || 'Diesel'})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0d1626] p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>LPOs ({visibleLpos.length})</span>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={lookup}
                onChange={(e) => setLookup(e.target.value)}
                placeholder="Search plate, LPO, driver..."
                className="w-full rounded-lg border border-slate-700 bg-[#08101c] py-1.5 pl-8 pr-3 text-xs text-white"
              />
            </div>
          </div>

          <div className="space-y-3">
            {visibleLpos.map((lpo) => {
              const isReady =
                lpo.status !== 'Dispensed & Invoiced' &&
                !(typeof (lpo.status || '') === 'symbol' ? '' : String(lpo.status || '')).includes('Cash');
              const cashReceived = Boolean(cashReceivedByLpo[lpo.id]);

              return (
                <div
                  key={lpo.id}
                  className={`rounded-xl border p-4 ${
                    isReady
                      ? 'border-emerald-500/30 bg-[#08101c]'
                      : 'border-slate-800 bg-[#08101c]/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-white">{lpo.id}</span>
                      <span className="ml-2 rounded-full bg-slate-800 px-2.5 py-0.5 font-mono text-[11px] text-sky-300">
                        {lpo.truckPlate}
                      </span>
                      <span className="ml-2 text-xs text-slate-400">{lpo.clientName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {cashReceived && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                          <Banknote className="h-3 w-3" /> Cash Received
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          isReady
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-slate-700/60 text-slate-300'
                        }`}
                      >
                        {isReady ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <AlertTriangle className="h-3 w-3 text-slate-400" />
                        )}
                        {lpo.status}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
                    <div>
                      Driver: <strong className="text-white">{lpo.driver}</strong> •{' '}
                      <strong className="text-emerald-300">
                        {Number(lpo.authorizedLiters || 0).toLocaleString()} L {lpo.grade}
                      </strong>{' '}
                      (KES {Number(lpo.totalValue || 0).toLocaleString()})
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleLpoCashReceived(lpo)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                          cashReceived
                            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                            : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        <Banknote className="h-3.5 w-3.5" />
                        {cashReceived ? 'Cash Received ✓' : 'Received Cash?'}
                      </button>

                      {isReady && (
                        <button
                          type="button"
                          onClick={() => authorizeDispense(lpo.id, pumpChoice)}
                          style={{ backgroundColor: brand?.primaryColor || '#1E3A8A' }}
                          className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90"
                        >
                          <Fuel className="h-3.5 w-3.5" /> Dispense ({pumpChoice})
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setPreviewDoc({
                            type: 'elpo',
                            docNumber: lpo.id,
                            clientName: lpo.clientName,
                            truckPlate: lpo.truckPlate,
                            driver: lpo.driver,
                            grade: lpo.grade,
                            liters: lpo.authorizedLiters,
                            rate: lpo.rate,
                            amount: lpo.totalValue,
                            date: lpo.createdAt,
                          })
                        }
                        className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-slate-700"
                      >
                        View LPO
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {!visibleLpos.length && (
              <p className="py-6 text-center text-xs text-slate-500">No matching LPOs found.</p>
            )}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0d1626] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Banknote className="h-4 w-4 text-emerald-400" />
            <span>Paid in Cash</span>
          </div>

          <form onSubmit={handleCashSubmit} className="space-y-3 text-xs">
            <label className="block text-slate-300">
              Vehicle / Plate
              <input
                value={cashPlate}
                onChange={(e) => setCashPlate(e.target.value)}
                placeholder="e.g. KDB 402C or CASH"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-slate-300">
                Fuel Grade
                <select
                  value={cashGrade}
                  onChange={(e) => setCashGrade(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-2.5 py-2 text-white"
                >
                  <option value="Diesel">Diesel</option>
                  <option value="Petrol">Petrol</option>
                </select>
              </label>

              <label className="text-slate-300">
                Liters (L)
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  value={cashLiters}
                  onChange={(e) => setCashLiters(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-2.5 py-2 text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-slate-300">
                Rate (KES/L)
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  value={cashRate}
                  onChange={(e) => setCashRate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-2.5 py-2 text-white"
                />
              </label>

              <label className="text-slate-300">
                LPO Ref (optional)
                <input
                  value={cashLpoRef}
                  onChange={(e) => setCashLpoRef(e.target.value)}
                  placeholder="eLPO-2026-..."
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-2.5 py-2 text-white"
                />
              </label>
            </div>

            <label className="block text-slate-300">
              Attendant / Customer Note
              <input
                value={cashDriver}
                onChange={(e) => setCashDriver(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
              />
            </label>

            <div className="rounded-lg border border-slate-800 bg-[#08101c] px-3 py-2 text-xs text-slate-300">
              Cash Total:{' '}
              <strong className="text-emerald-400">
                KES {(Number(cashLiters || 0) * Number(cashRate || 0)).toLocaleString()}
              </strong>
            </div>

            <button
              type="submit"
              disabled={savingCash}
              className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {savingCash ? 'Recording Cash…' : 'Record Paid in Cash'}
            </button>
          </form>

          <div className="border-t border-slate-800 pt-3">
            <div className="mb-2 text-xs font-medium text-slate-400">
              Recent Cash Payments ({cashSales.length})
            </div>
            <div className="max-h-56 space-y-1.5 overflow-y-auto text-xs">
              {cashSales.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#08101c] px-3 py-2"
                >
                  <div>
                    <div className="font-mono font-semibold text-white">{item.truckPlate}</div>
                    <div className="text-[11px] text-slate-400">
                      {item.liters} L {item.grade} • {item.time}
                    </div>
                  </div>
                  <div className="text-right font-semibold text-emerald-400">
                    KES {Number(item.totalValue || 0).toLocaleString()}
                  </div>
                </div>
              ))}
              {!cashSales.length && (
                <p className="text-slate-500">No cash payments logged yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
