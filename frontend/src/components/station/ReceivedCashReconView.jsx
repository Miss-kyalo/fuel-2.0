import React, { useMemo, useState } from 'react';
import { Banknote, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function ReceivedCashReconView() {
  const { fuelEntries, showToast } = useFuelGuard();
  const [reconciledMap, setReconciledMap] = useState({});
  const [dateFilter, setDateFilter] = useState('All');

  const cashEntries = useMemo(
    () =>
      fuelEntries.filter(
        (entry) =>
          entry.paidInCash ||
          entry.paymentMethod === 'Cash' ||
          (typeof (entry.id || '') === 'symbol' ? '' : String(entry.id || '')).startsWith('CASH-')
      ),
    [fuelEntries]
  );

  const dailyTotals = useMemo(() => {
    const map = new Map();
    for (const item of cashEntries) {
      const dayKey = item.date || 'Today';
      const current = map.get(dayKey) || { date: dayKey, count: 0, totalKes: 0, liters: 0 };
      current.count += 1;
      current.totalKes += Number(item.totalValue || 0);
      current.liters += Number(item.liters || 0);
      map.set(dayKey, current);
    }
    return [...map.values()];
  }, [cashEntries]);

  const todayLabel = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const todayCashKes = useMemo(
    () =>
      dailyTotals
        .filter((d) => d.date === todayLabel || d.date === 'Today')
        .reduce((sum, d) => sum + d.totalKes, 0),
    [dailyTotals, todayLabel]
  );

  const filteredEntries = useMemo(() => {
    if (dateFilter === 'All') return cashEntries;
    return cashEntries.filter((e) => (e.date || 'Today') === dateFilter);
  }, [cashEntries, dateFilter]);

  const unreconciledKes = useMemo(
    () =>
      cashEntries
        .filter((e) => !reconciledMap[e.id])
        .reduce((sum, e) => sum + Number(e.totalValue || 0), 0),
    [cashEntries, reconciledMap]
  );

  const toggleReconcile = (entry) => {
    setReconciledMap((prev) => {
      const next = !prev[entry.id];
      showToast(
        next
          ? `Reconciled cash entry ${entry.id} (KES ${Number(entry.totalValue || 0).toLocaleString()}).`
          : `Marked cash entry ${entry.id} as unreconciled.`
      );
      return { ...prev, [entry.id]: next };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white">Received Cash & Reconciliation</h1>
          <p className="text-xs text-slate-400">
            Track daily cash collected at the station and reconcile cash entries against shift/safe
            handover.
          </p>
        </div>

        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#0d1626] px-3 py-2 text-xs text-white"
        >
          <option value="All">All Dates ({cashEntries.length})</option>
          {dailyTotals.map((d) => (
            <option key={d.date} value={d.date}>
              {d.date} — KES {d.totalKes.toLocaleString()}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-500/30 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Daily Cash Collected ({todayLabel})</div>
          <div className="mt-1 text-xl font-bold text-emerald-400">
            KES {todayCashKes.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">Live forecourt cash drawer</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Unreconciled Cash</div>
          <div className="mt-1 text-xl font-bold text-amber-400">
            KES {unreconciledKes.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">Awaiting shift/safe sign-off</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Cash Days Recorded</div>
          <div className="mt-1 text-xl font-bold text-white">{dailyTotals.length}</div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {cashEntries.length} total cash ticket(s)
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0d1626] p-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-white">
          <Banknote className="h-4 w-4 text-emerald-400" />
          <span>Daily Cash Collected Breakdown</span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {dailyTotals.map((day) => (
            <button
              key={day.date}
              type="button"
              onClick={() => setDateFilter(day.date)}
              className={`rounded-xl border p-3 text-left text-xs transition ${
                dateFilter === day.date
                  ? 'border-emerald-500/50 bg-emerald-950/20'
                  : 'border-slate-800 bg-[#08101c] hover:border-slate-700'
              }`}
            >
              <div className="font-semibold text-white">{day.date}</div>
              <div className="mt-1 text-base font-bold text-emerald-400">
                KES {day.totalKes.toLocaleString()}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                {day.count} sale(s) • {day.liters.toLocaleString()} L
              </div>
            </button>
          ))}
          {!dailyTotals.length && (
            <div className="col-span-full py-3 text-xs text-slate-500">
              No daily cash collected yet.
            </div>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0d1626]">
        <div className="border-b border-slate-800 px-5 py-3.5 text-sm font-semibold text-white">
          Cash Reconciliation Queue
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#08101c] text-slate-400">
              <tr>
                <th className="px-4 py-3">Cash Ref / Date</th>
                <th className="px-4 py-3">Vehicle / Pump</th>
                <th className="px-4 py-3">Fuel</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Reconcile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {filteredEntries.map((item) => {
                const isReconciled = Boolean(reconciledMap[item.id]);
                return (
                  <tr key={item.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold text-white">{item.id}</div>
                      <div className="text-[11px] text-slate-400">
                        {item.date || todayLabel} • {item.time || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-white">{item.truckPlate}</div>
                      <div className="text-[11px] text-slate-400">{item.pump || 'Pump 1'}</div>
                    </td>
                    <td className="px-4 py-3">
                      {item.liters} L {item.grade}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-400">
                      KES {Number(item.totalValue || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          isReconciled
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {isReconciled ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {isReconciled ? 'Reconciled' : 'Unreconciled'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleReconcile(item)}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                          isReconciled
                            ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'bg-emerald-600 text-white hover:bg-emerald-500'
                        }`}
                      >
                        <RefreshCw className="h-3 w-3" />
                        {isReconciled ? 'Reconciled' : 'Reconcile Cash'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!filteredEntries.length && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No cash entries recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
