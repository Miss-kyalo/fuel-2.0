// src/components/station/LiveForecourtControlView.jsx
import React, { useState } from 'react';
import { AlertOctagon, Pause, Play, Square } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function LiveForecourtControlView() {
  const { pumps, triggerPumpAction, brand, mpesaCallbacks, receiveMpesaCallback } = useFuelGuard();
  const [callback, setCallback] = useState({ mpesaRef: '', accountRef: '', amount: '' });

  const runAction = async (pump, action) => {
    await triggerPumpAction(pump.id, action);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-white">Forecourt Live Operations</h1>
        <p className="text-xs text-slate-400">
          Prototype pump telemetry and action controls. Physical pump control is not connected.
        </p>
      </div>
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
        Simulation only: displayed telemetry is sample data. Do not use these controls to operate
        real dispensing equipment.
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        {pumps.map((pump) => {
          const progress = pump.targetLiters
            ? Math.min(100, (Number(pump.dispensedLiters || 0) / Number(pump.targetLiters)) * 100)
            : 0;
          return (
            <article
              key={pump.id}
              className="rounded-xl border border-slate-800 bg-[#0d1626] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-white">{pump.label}</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {pump.id} · Tank {pump.tankId}
                  </p>
                </div>
                <span className="rounded-full bg-sky-500/15 px-2.5 py-1 text-[11px] font-medium text-sky-300">
                  {pump.status}
                </span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-slate-400">Dispensed</p>
                  <p className="mt-1 font-semibold text-white">{pump.dispensedLiters} L</p>
                </div>
                <div>
                  <p className="text-slate-400">Target</p>
                  <p className="mt-1 font-semibold text-white">{pump.targetLiters} L</p>
                </div>
                <div>
                  <p className="text-slate-400">Flow</p>
                  <p className="mt-1 font-semibold text-white">{pump.flowRateLpm} L/min</p>
                </div>
                <div>
                  <p className="text-slate-400">Payment</p>
                  <p className="mt-1 font-semibold text-white">{pump.mpesaRef || '—'}</p>
                </div>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => runAction(pump, 'start')}
                  style={{ backgroundColor: brand.primaryColor }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white"
                >
                  <Play className="h-3.5 w-3.5" /> Start
                </button>
                <button
                  type="button"
                  onClick={() => runAction(pump, 'pause')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200"
                >
                  <Pause className="h-3.5 w-3.5" /> Pause
                </button>
                <button
                  type="button"
                  onClick={() => runAction(pump, 'resume')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200"
                >
                  <Play className="h-3.5 w-3.5" /> Resume
                </button>
                <button
                  type="button"
                  onClick={() => runAction(pump, 'complete')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700 px-3 py-2 text-xs text-emerald-300"
                >
                  <Square className="h-3.5 w-3.5" /> Complete & issue demo invoice
                </button>
                <button
                  type="button"
                  onClick={() => runAction(pump, 'emergency_stop')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-800 bg-red-950/30 px-3 py-2 text-xs text-red-300"
                >
                  <AlertOctagon className="h-3.5 w-3.5" /> Emergency stop
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <section className="rounded-xl border border-slate-800 bg-[#0d1626] p-5">
        <div className="mb-4">
          <h2 className="font-semibold text-white">M-Pesa C2B callback matching (demo)</h2>
          <p className="text-xs text-slate-400">
            Manually simulate a callback to test account-to-pump matching. No Safaricom
            integration is active.
          </p>
        </div>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            await receiveMpesaCallback(callback);
            setCallback({ mpesaRef: '', accountRef: '', amount: '' });
          }}
          className="mb-4 grid gap-2 sm:grid-cols-4"
        >
          <input
            required
            placeholder="M-Pesa reference"
            value={callback.mpesaRef}
            onChange={(event) => setCallback({ ...callback, mpesaRef: event.target.value })}
            className="rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
          />
          <input
            required
            placeholder="Account e.g. PUMP3-KDC333C"
            value={callback.accountRef}
            onChange={(event) => setCallback({ ...callback, accountRef: event.target.value })}
            className="rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
          />
          <input
            required
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Amount (KES)"
            value={callback.amount}
            onChange={(event) => setCallback({ ...callback, amount: event.target.value })}
            className="rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"
          >
            Simulate C2B callback
          </button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="text-slate-400">
              <tr>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2">M-Pesa ref</th>
                <th className="px-3 py-2">Account</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2">Match</th>
                <th className="px-3 py-2">eTIMS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {mpesaCallbacks.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2">{item.timestamp}</td>
                  <td className="px-3 py-2 font-mono">{item.mpesaRef}</td>
                  <td className="px-3 py-2">{item.accountRef}</td>
                  <td className="px-3 py-2">KES {Number(item.amount || 0).toLocaleString()}</td>
                  <td className="px-3 py-2">{item.matchStatus}</td>
                  <td className="px-3 py-2">{item.etimsStatus}</td>
                </tr>
              ))}
              {!mpesaCallbacks.length && (
                <tr>
                  <td colSpan={6} className="px-3 py-5 text-center text-slate-500">
                    No callback events recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}