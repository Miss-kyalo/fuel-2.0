// src/components/station/StationForecourtView.jsx
import React, { useState, useEffect } from 'react';
import {
  Search,
  Fuel,
  FileCheck,
  QrCode,
  AlertTriangle,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function StationForecourtView() {
  const {
    fuelEntries,
    lpos,
    authorizeDispense,
    creditLimit,
    outstandingBalance,
    tanks,
    brand,
    setPreviewDoc,
    showToast,
  } = useFuelGuard();

  const [selectedEntryId, setSelectedEntryId] = useState(fuelEntries[0]?.id || '');
  const [truckSearch, setTruckSearch] = useState('KDA 111A');
  const [selectedPump, setSelectedPump] = useState('Pump 1');

  useEffect(() => {
    if (!selectedEntryId && fuelEntries[0]?.id) {
      setSelectedEntryId(fuelEntries[0].id);
    }
  }, [fuelEntries, selectedEntryId]);

  const activeEntry = fuelEntries.find((f) => f.id === selectedEntryId) || fuelEntries[0] || null;
  const matchedLpo =
    lpos.find(
      (l) =>
        String(l.truckPlate || '')
          .toLowerCase()
          .includes(truckSearch.toLowerCase()) ||
        String(l.id || '')
          .toLowerCase()
          .includes(truckSearch.toLowerCase())
    ) ||
    lpos[0] ||
    null;

  const availableCredit = Math.max(
    0,
    Number(creditLimit || 0) - Number(outstandingBalance || 0)
  );
  const primaryTank = tanks[0] || null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-5 lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">
                Forecourt Truck & e-LPO Dispatch
              </h2>
              <p className="text-xs text-slate-400">
                Verify Truck Plate or e-LPO # and authorize automated pump release
              </p>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={truckSearch}
                onChange={(e) => setTruckSearch(e.target.value)}
                placeholder="Search Truck Plate or e-LPO #"
                className="rounded-lg border border-slate-700 bg-[#08101c] py-1.5 pl-8 pr-3 text-xs text-white"
              />
            </div>
          </div>

          {matchedLpo && (
            <div className="rounded-xl border border-slate-800 bg-[#08101c] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <div className="text-sm font-bold text-white">
                    TRUCK ID: {matchedLpo.truckPlate}
                  </div>
                  <div className="text-xs text-slate-400">
                    Client: <strong className="text-slate-200">{matchedLpo.clientName}</strong> •
                    Driver: {matchedLpo.driver}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-400">Fleet Credit Available</div>
                  <div className="text-xs font-bold text-emerald-400">
                    KES {availableCredit.toLocaleString()} /{' '}
                    {Number(creditLimit || 0).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div>
                  <div className="text-slate-400">Active Electronic LPO</div>
                  <div className="mt-0.5 font-mono font-semibold text-sky-400">{matchedLpo.id}</div>
                </div>
                <div>
                  <div className="text-slate-400">Authorized Volume</div>
                  <div className="mt-0.5 font-semibold text-white">
                    {matchedLpo.authorizedLiters} Liters {matchedLpo.grade}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Estimated Value</div>
                  <div className="mt-0.5 font-semibold text-white">
                    KES {Number(matchedLpo.totalValue || 0).toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">LPO Status</div>
                  <div className="mt-0.5 font-semibold text-emerald-400">{matchedLpo.status}</div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedPump}
                    onChange={(e) => setSelectedPump(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-[#0d1626] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="Pump 1">Pump 1 (Diesel)</option>
                    <option value="Pump 2">Pump 2 (Diesel)</option>
                    <option value="Pump 3">Pump 3 (Super Petrol)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => authorizeDispense(matchedLpo.id, selectedPump)}
                    style={{ backgroundColor: brand.primaryColor }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow hover:opacity-90"
                  >
                    <Fuel className="h-3.5 w-3.5" /> Authorize & Dispense Fuel ({selectedPump})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        type: 'elpo',
                        docNumber: matchedLpo.id,
                        clientName: matchedLpo.clientName,
                        truckPlate: matchedLpo.truckPlate,
                        driver: matchedLpo.driver,
                        grade: matchedLpo.grade,
                        liters: matchedLpo.authorizedLiters,
                        rate: matchedLpo.rate,
                        amount: matchedLpo.totalValue,
                        date: matchedLpo.createdAt,
                      })
                    }
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-200 hover:bg-slate-700"
                  >
                    View Electronic LPO PDF
                  </button>
                </div>
                <div className="text-[11px] text-emerald-400">
                  ● Dispenser Connected
                  {primaryTank
                    ? ` • ${primaryTank.name}: ${Number(
                        primaryTank.currentLiters || 0
                      ).toLocaleString()} L`
                    : ''}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0d1626] p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                M-Pesa QR Hanger Card
              </span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                LIPA NA M-PESA
              </span>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-[#08101c] p-4 text-center">
              <div className="rounded bg-emerald-600 py-1 text-xs font-bold text-white">
                LIPA NA M-PESA • {selectedPump.toUpperCase()}
              </div>
              <div className="mt-2 font-mono text-xs font-bold text-white">PAYBILL: 174379</div>
              <div className="text-[11px] text-slate-400">ACCOUNT: PUMP1-[PLATE]</div>
              <div className="mx-auto my-3 flex h-24 w-24 items-center justify-center rounded-lg bg-white p-2">
                <QrCode className="h-20 w-20 text-slate-900" />
              </div>
              <button
                type="button"
                onClick={() => showToast('Printable A5 M-Pesa Pump Placard PDF generated.')}
                className="w-full rounded-lg bg-sky-600 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
              >
                Download Printable A5 Placard
              </button>
            </div>
          </div>

          <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-300">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5" /> Live Forecourt Alert
            </div>
            <div className="mt-0.5 text-[11px]">
              Tank 1 Diesel: -180 L variance flagged on SUP-2026-8912
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1626] lg:col-span-2">
          <div className="border-b border-slate-800 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-white">
              Live Fuel Dispense Ledger • 1-to-1 Document Linking
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#08101c] text-slate-400">
                <tr>
                  <th className="px-4 py-3">Fuel Entry ID</th>
                  <th className="px-4 py-3">Truck Plate</th>
                  <th className="px-4 py-3">Fuel & Liters</th>
                  <th className="px-4 py-3">Total Value</th>
                  <th className="px-4 py-3">Linked e-LPO #</th>
                  <th className="px-4 py-3">Linked eTIMS Invoice #</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {fuelEntries.map((entry) => (
                  <tr
                    key={entry.id}
                    onClick={() => setSelectedEntryId(entry.id)}
                    className={`cursor-pointer transition hover:bg-slate-800/40 ${
                      activeEntry?.id === entry.id ? 'bg-sky-950/25' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-sky-400">{entry.id}</td>
                    <td className="px-4 py-3 font-semibold text-white">{entry.truckPlate}</td>
                    <td className="px-4 py-3">
                      {entry.grade} • {entry.liters} L
                    </td>
                    <td className="px-4 py-3 font-semibold text-white">
                      KES {Number(entry.totalValue || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">
                      {entry.lpoNumber}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-emerald-400">
                      {entry.invoiceNumber}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {activeEntry && (
          <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-white">Matched Entry Inspector</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                <CheckCircle2 className="h-3 w-3" /> Audit Locked
              </span>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#08101c] p-3.5 text-xs">
              <div className="font-mono font-bold text-sky-400">{activeEntry.id}</div>
              <div className="mt-1 text-slate-300">
                Truck: <strong className="text-white">{activeEntry.truckPlate}</strong> • Driver:{' '}
                {activeEntry.driver}
              </div>
              <div className="mt-0.5 text-slate-300">
                Dispensed: {activeEntry.pump} • {activeEntry.liters}.00 L @ KES{' '}
                {Number(activeEntry.rate || 0).toFixed(2)} ={' '}
                <strong className="text-white">
                  KES {Number(activeEntry.totalValue || 0).toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <button
                type="button"
                onClick={() =>
                  setPreviewDoc({
                    type: 'elpo',
                    docNumber: activeEntry.lpoNumber,
                    clientName: activeEntry.clientName,
                    truckPlate: activeEntry.truckPlate,
                    driver: activeEntry.driver,
                    grade: activeEntry.grade,
                    liters: activeEntry.liters,
                    rate: activeEntry.rate,
                    amount: activeEntry.totalValue,
                    date: activeEntry.date,
                  })
                }
                style={{ backgroundColor: brand.primaryColor }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-white hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" /> Download e-LPO PDF ({activeEntry.id})
              </button>

              <button
                type="button"
                onClick={() =>
                  setPreviewDoc({
                    type: 'invoice',
                    docNumber: activeEntry.invoiceNumber,
                    clientName: activeEntry.clientName,
                    truckPlate: activeEntry.truckPlate,
                    driver: activeEntry.driver,
                    grade: activeEntry.grade,
                    liters: activeEntry.liters,
                    rate: activeEntry.rate,
                    amount: activeEntry.totalValue,
                    ref: activeEntry.lpoNumber,
                    date: activeEntry.date,
                  })
                }
                style={{ backgroundColor: brand.accentColor }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-white hover:opacity-90"
              >
                <FileCheck className="h-3.5 w-3.5" /> Download Tax Invoice PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}