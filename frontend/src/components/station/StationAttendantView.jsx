// src/components/station/StationAttendantView.jsx
import React, { useMemo, useState } from 'react';
import {
  Search,
  ShieldCheck,
  AlertTriangle,
  Fuel,
  Bell,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function StationAttendantView() {
  const {
    lpos,
    vehicles,
    pumps,
    authorizeDispense,
    notifications,
    markAllNotificationsRead,
    brand,
    setPreviewDoc,
  } = useFuelGuard();

  const [lookup, setLookup] = useState('');
  const [pumpChoice, setPumpChoice] = useState('Pump 1');

  const query = lookup.trim().toLowerCase();

  const matchingLpos = useMemo(() => {
    if (!query) return lpos;
    return lpos.filter((lpo) =>
      [lpo.id, lpo.truckPlate, lpo.driver, lpo.clientName].some((val) =>
        (typeof (val || '') === 'symbol' ? '' : String(val || '')).toLowerCase().includes(query)
      )
    );
  }, [lpos, query]);

  const primaryMatch = matchingLpos[0] || null;
  const isAuthorizedReady =
    primaryMatch && primaryMatch.status !== 'Dispensed & Invoiced';

  const matchedVehicle = useMemo(() => {
    const plateKey = (typeof (primaryMatch?.truckPlate || lookup) === 'symbol' ? '' : String((primaryMatch?.truckPlate || lookup || ''))).trim().toLowerCase();
    if (!plateKey) return null;
    return vehicles.find((v) => (typeof (v.plate || '') === 'symbol' ? '' : String(v.plate || '')).toLowerCase().includes(plateKey)) || null;
  }, [vehicles, primaryMatch, lookup]);

  const stationAlerts = useMemo(
    () => notifications.filter((n) => n.audience === 'station' || n.audience === 'both'),
    [notifications]
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white">
            Station Attendant Companion • LPO Verification
          </h1>
          <p className="text-xs text-slate-400">
            Look up a truck plate, driver, or e-LPO code to confirm fueling authorization before
            opening a nozzle.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={pumpChoice}
            onChange={(e) => setPumpChoice(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0d1626] px-3 py-2 text-xs text-white"
          >
            {pumps.map((p, idx) => {
              const label = `Pump ${idx + 1}`;
              return (
                <option key={p.id || label} value={label}>
                  {label} ({p.grade})
                </option>
              );
            })}
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0d1626] p-5">
        <label className="mb-2 block text-xs font-medium text-slate-300">
          Truck Plate / Driver / e-LPO Number
        </label>
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder="Type e.g. KDA 111A, eLPO-2026-9421, or James Mwangi..."
            className="w-full rounded-xl border border-slate-700 bg-[#08101c] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500"
          />
        </div>

        {query && !primaryMatch ? (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-950/25 p-4 text-rose-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <div className="text-sm font-bold">NO AUTHORIZED LPO FOUND</div>
              <p className="mt-1 text-xs text-rose-200/80">
                No matching e-LPO for &ldquo;{lookup}&rdquo;. Do not dispense on credit without
                manager approval or M-Pesa payment.
              </p>
            </div>
          </div>
        ) : primaryMatch ? (
          <div
            className={`mt-4 rounded-xl border p-4 ${
              isAuthorizedReady
                ? 'border-emerald-500/40 bg-emerald-950/20'
                : 'border-slate-700 bg-[#08101c]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                {isAuthorizedReady ? (
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-sky-400" />
                )}
                <span className="text-sm font-bold text-white">
                  {isAuthorizedReady
                    ? `AUTHORIZED TO DISPENSE • ${primaryMatch.id}`
                    : `${primaryMatch.status.toUpperCase()} • ${primaryMatch.id}`}
                </span>
              </div>
              <span className="rounded-full bg-slate-800 px-3 py-1 font-mono text-xs text-slate-200">
                {primaryMatch.truckPlate}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div>
                <div className="text-slate-400">Client</div>
                <div className="mt-0.5 font-semibold text-white">{primaryMatch.clientName}</div>
              </div>
              <div>
                <div className="text-slate-400">Driver</div>
                <div className="mt-0.5 font-semibold text-white">{primaryMatch.driver}</div>
              </div>
              <div>
                <div className="text-slate-400">Authorized Fuel</div>
                <div className="mt-0.5 font-semibold text-emerald-300">
                  {Number(primaryMatch.authorizedLiters || 0).toLocaleString()} L •{' '}
                  {primaryMatch.grade}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Value / Validity</div>
                <div className="mt-0.5 font-semibold text-white">
                  KES {Number(primaryMatch.totalValue || 0).toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">{primaryMatch.validity}</div>
              </div>
            </div>

            {matchedVehicle && (
              <div className="mt-3 rounded-lg border border-slate-800 bg-[#0d1626] px-3 py-2 text-xs text-slate-300">
                Fleet Daily Limit: Used{' '}
                <strong className="text-white">{matchedVehicle.usedToday || 0} L</strong> of{' '}
                <strong className="text-white">{matchedVehicle.dailyLimit || 0} L</strong> (
                {matchedVehicle.status || 'Active'})
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {isAuthorizedReady && (
                <button
                  type="button"
                  onClick={() => authorizeDispense(primaryMatch.id, pumpChoice)}
                  style={{ backgroundColor: brand.primaryColor }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Fuel className="h-4 w-4" /> Confirm Fueling on {pumpChoice} & Notify Client
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setPreviewDoc({
                    type: 'elpo',
                    docNumber: primaryMatch.id,
                    clientName: primaryMatch.clientName,
                    truckPlate: primaryMatch.truckPlate,
                    driver: primaryMatch.driver,
                    grade: primaryMatch.grade,
                    liters: primaryMatch.authorizedLiters,
                    rate: primaryMatch.rate,
                    amount: primaryMatch.totalValue,
                    date: primaryMatch.createdAt,
                  })
                }
                className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                Inspect e-LPO Pass
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0d1626] p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Bell className="h-4 w-4 text-sky-400" />
            <span>Station Dispatch & Discrepancy Alerts</span>
          </div>
          {stationAlerts.some((a) => !a.read) && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-xs text-sky-400 hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>

        <div className="space-y-2">
          {stationAlerts.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-3 text-xs ${
                item.severity === 'warning'
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-100'
                  : 'border-slate-800 bg-[#08101c] text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between font-semibold">
                <span>{item.title}</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock className="h-3 w-3" /> {item.timestamp}
                </span>
              </div>
              <p className="mt-1 text-slate-300">{item.message}</p>
            </div>
          ))}
          {!stationAlerts.length && (
            <p className="text-xs text-slate-500">
              New LPOs and discrepancy alerts will appear here automatically.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}