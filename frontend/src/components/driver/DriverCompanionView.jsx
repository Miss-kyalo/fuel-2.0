// src/components/driver/DriverCompanionView.jsx
import React from 'react';
import { QrCode, Download, CheckCircle2, Fuel, Share2 } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function DriverCompanionView() {
  const { fuelEntries, lpos, brand, setPreviewDoc, showToast } = useFuelGuard();

  const latestEntry = fuelEntries[0] || null;
  const latestLpo = lpos[0] || null;

  const clientName = brand?.clientName || 'Fleet Client';
  const primaryColor = brand?.primaryColor || '#0284C7';
  const truckPlate = latestLpo?.truckPlate || latestEntry?.truckPlate || '—';
  const lpoId = latestLpo?.id || latestEntry?.lpoNumber || 'No active e-LPO';
  const lpoLiters = Number(latestLpo?.authorizedLiters || 0);
  const lpoGrade = latestLpo?.grade || 'Diesel';
  const lpoDriver = latestLpo?.driver || latestEntry?.driver || '—';
  const lpoStatus = latestLpo?.status || 'Pending Authorization';

  const entryId = latestEntry?.id || 'No fuel entry yet';
  const entryTotalValue = Number(latestEntry?.totalValue || 0);
  const entryLiters = Number(latestEntry?.liters || 0);

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-[2.5rem] border-4 border-slate-700 bg-[#08101c] p-5 shadow-2xl">
        <div className="mx-auto mb-4 h-1.5 w-20 rounded-full bg-slate-700" />

        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div
              style={{ backgroundColor: primaryColor }}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
            >
              FG
            </div>
            <div>
              <div className="text-xs font-bold text-white">FuelGuard Driver Companion</div>
              <div className="text-[11px] text-slate-400">
                {clientName} • {truckPlate}
              </div>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
            Online
          </span>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-2xl border border-emerald-500/30 bg-[#0d1626] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-400">Authorized Electronic LPO</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-white">{lpoId}</div>
            <div className="mt-0.5 text-xs text-slate-300">
              {lpoLiters} L {lpoGrade} • Driver: {lpoDriver}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">{lpoStatus}</div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0d1626] p-4 text-center">
            <div className="text-xs font-semibold text-white">
              Live KRA eTIMS Verification QR
            </div>
            <div className="mx-auto my-3 flex h-32 w-32 items-center justify-center rounded-xl bg-white p-2">
              <QrCode className="h-24 w-24 text-slate-900" />
            </div>
            <div className="font-mono text-[11px] text-slate-400">Matched Entry: {entryId}</div>
            <div className="text-xs font-semibold text-white">
              KES {entryTotalValue.toLocaleString()} ({entryLiters} L)
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={!latestEntry && !latestLpo}
              onClick={() =>
                setPreviewDoc({
                  type: 'elpo',
                  docNumber: latestEntry?.lpoNumber || latestLpo?.id || 'e-LPO',
                  clientName: latestEntry?.clientName || latestLpo?.clientName || clientName,
                  truckPlate: latestEntry?.truckPlate || latestLpo?.truckPlate || truckPlate,
                  driver: latestEntry?.driver || latestLpo?.driver || lpoDriver,
                  grade: latestEntry?.grade || latestLpo?.grade || lpoGrade,
                  liters: entryLiters || lpoLiters,
                  rate: Number(latestEntry?.rate || latestLpo?.rate || 200),
                  amount: entryTotalValue || Number(latestLpo?.totalValue || 0),
                  date: latestEntry?.date || latestLpo?.createdAt,
                })
              }
              style={{ backgroundColor: primaryColor }}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-4 w-4" /> Download e-LPO PDF
            </button>
            <button
              type="button"
              disabled={!latestEntry}
              onClick={() =>
                latestEntry &&
                setPreviewDoc({
                  type: 'invoice',
                  docNumber: latestEntry.invoiceNumber,
                  clientName: latestEntry.clientName,
                  truckPlate: latestEntry.truckPlate,
                  driver: latestEntry.driver,
                  grade: latestEntry.grade,
                  liters: entryLiters,
                  rate: Number(latestEntry.rate || 200),
                  amount: entryTotalValue,
                  ref: latestEntry.lpoNumber,
                  date: latestEntry.date,
                })
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0d1626] py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Fuel className="h-4 w-4 text-emerald-400" /> Download Tax Invoice PDF
            </button>
            <button
              type="button"
              onClick={() => showToast('eTIMS Receipt shared to Fleet Manager via WhatsApp.')}
              className="flex w-full items-center justify-center gap-1.5 py-1.5 text-xs text-sky-400 hover:underline"
            >
              <Share2 className="h-3.5 w-3.5" /> Share Receipt via WhatsApp / Email
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}