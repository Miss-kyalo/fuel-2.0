import React, { useState } from 'react';
import { Check, X, Download, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function StationDisputesView() {
  const { disputes, resolveDispute, setPreviewDoc, brand } = useFuelGuard();
  const [selectedId, setSelectedId] = useState(disputes[0]?.id || 'DISP-0413');

  const activeDispute = disputes.find((d) => d.id === selectedId) || disputes[0];
  const pendingCount = disputes.filter((d) => d.status === 'Under Review').length;
  const approvedCount = disputes.filter((d) => d.status === 'Resolved').length;
  const disputedValue = disputes
    .filter((d) => d.status === 'Under Review')
    .reduce((sum, d) => sum + d.disputedAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">
            Incoming Client Disputes & Resolutions
          </h1>
          <p className="text-sm text-slate-400">
            Review disputed entries, verify e-LPO terms, and issue KRA-certified Credit Notes
          </p>
        </div>
        <select
          value={activeDispute?.id || ''}
          onChange={(e) => setSelectedId(e.target.value)}
          className="rounded-lg border border-slate-700 bg-[#0d1626] px-3 py-1.5 text-xs font-medium text-white"
        >
          {disputes.map((d) => (
            <option key={d.id} value={d.id}>
              Selected: {d.id} ({d.clientName})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Pending Investigation</div>
          <div className="mt-1 text-2xl font-bold text-amber-400">{pendingCount} Action Required</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Approved Credit Notes</div>
          <div className="mt-1 text-2xl font-bold text-emerald-400">{approvedCount} Issued</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Disputed Value Under Review</div>
          <div className="mt-1 text-2xl font-bold text-white">
            KES {disputedValue.toLocaleString()}
          </div>
        </div>
      </div>

      {activeDispute && (
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-5 space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm font-medium text-amber-300">
            <span className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" />
              Reviewing Dispute: {activeDispute.id} • {activeDispute.clientName}
            </span>
            <span className="text-xs">Status: {activeDispute.status}</span>
          </div>

          <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs text-slate-300">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> Verified Evidence Panel
            </div>
            <div>{activeDispute.notes}</div>
            <div className="mt-1 font-semibold text-emerald-400">
              Calculated Variance: KES {activeDispute.disputedAmount.toLocaleString()}.00 credit due
            </div>
          </div>

          {activeDispute.status === 'Under Review' ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => resolveDispute(activeDispute.id, true)}
                style={{ backgroundColor: brand.accentColor }}
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                <Check className="h-4 w-4" /> Approve & Issue eTIMS Credit Note (KES{' '}
                {activeDispute.disputedAmount.toLocaleString()})
              </button>
              <button
                onClick={() => resolveDispute(activeDispute.id, false)}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
              >
                <X className="h-4 w-4" /> Decline Dispute
              </button>
            </div>
          ) : (
            activeDispute.creditNoteNumber && (
              <button
                onClick={() =>
                  setPreviewDoc({
                    type: 'credit_note',
                    docNumber: activeDispute.creditNoteNumber,
                    clientName: activeDispute.clientName,
                    truckPlate: activeDispute.truckPlate,
                    liters: activeDispute.liters,
                    amount: activeDispute.disputedAmount,
                    ref: activeDispute.id,
                    date: activeDispute.dateRaised,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs text-sky-400 hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" /> View Credit Note {activeDispute.creditNoteNumber}{' '}
                PDF
              </button>
            )
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1626]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 bg-[#08101c] text-slate-400">
            <tr>
              <th className="px-4 py-3">Dispute ID</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Disputed (KES)</th>
              <th className="px-4 py-3">KRA eTIMS Status</th>
              <th className="px-4 py-3">Credit Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 text-slate-300">
            {disputes.map((d) => (
              <tr
                key={d.id}
                onClick={() => setSelectedId(d.id)}
                className="cursor-pointer hover:bg-slate-800/40"
              >
                <td className="px-4 py-3 font-mono font-semibold text-white">{d.id}</td>
                <td className="px-4 py-3">{d.dateRaised}</td>
                <td className="px-4 py-3">{d.clientName}</td>
                <td className="px-4 py-3 font-semibold text-white">
                  KES {d.disputedAmount.toLocaleString()}
                </td>
                <td className="px-4 py-3">{d.etimsStatus}</td>
                <td className="px-4 py-3">{d.creditNoteNumber || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
