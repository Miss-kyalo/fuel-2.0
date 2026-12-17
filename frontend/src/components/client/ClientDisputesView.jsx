// src/components/client/ClientDisputesView.jsx
import React, { useState, useEffect } from 'react';
import { Plus, Upload, Download, CheckCircle2 } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function ClientDisputesView() {

const handleDownloadCreditNote = (dispute) => {
  const noteId = dispute?.creditNoteId || dispute?.creditNoteNumber || dispute?.creditNote || `CN-${dispute?.id || 'NOTE'}`;
  const content = [
    'CREDIT NOTE',
    '========================================',
    `Credit Note #: ${noteId}`,
    `Dispute ID:     ${dispute?.id ?? 'N/A'}`,
    `Client:         ${dispute?.clientName ?? 'N/A'}`,
    `LPO / Ref:      ${dispute?.lpoId || dispute?.reference || 'N/A'}`,
    `Status:         ${dispute?.status ?? 'N/A'}`,
    `Credit Amount:  KES ${Number(dispute?.creditAmount ?? dispute?.amount ?? 0).toLocaleString()}`,
    `Notes:          ${dispute?.resolution || dispute?.reason || 'Approved credit adjustment'}`,
  ].join('\n');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${String(noteId).replace(/[^a-zA-Z0-9_-]/g, '_')}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

  const { disputes, fuelEntries, raiseDispute, setPreviewDoc, brand, showToast } = useFuelGuard();
  const [showForm, setShowForm] = useState(true);
  const [selectedEntryId, setSelectedEntryId] = useState(fuelEntries[0]?.id || '');
  const [category, setCategory] = useState('03 - Price / Discount Rate Discrepancy');
  const [disputedAmount, setDisputedAmount] = useState(840);
  const [notes, setNotes] = useState(
    'LPO eLPO-2026-9421 specifies contracted fuel rate KES 198.00/L with KES 2.00/L rebate, billed at KES 200.00/L.'
  );

  useEffect(() => {
    if (!selectedEntryId && fuelEntries[0]?.id) {
      setSelectedEntryId(fuelEntries[0].id);
    }
  }, [fuelEntries, selectedEntryId]);

  const openCount = disputes.filter((d) => d.status === 'Under Review').length;
  const resolvedCount = disputes.filter((d) => d.status === 'Resolved').length;
  const totalCreditIssued = disputes
    .filter((d) => d.status === 'Resolved')
    .reduce((sum, d) => sum + Number(d.disputedAmount || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amount = Number(disputedAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('Enter a disputed amount greater than zero.');
      return;
    }
    const targetEntry = fuelEntries.find((f) => f.id === selectedEntryId) || fuelEntries[0];
    if (!targetEntry) {
      showToast('No fuel entry available to dispute.');
      return;
    }
    const liters = Number(targetEntry.liters || 0);
    const billedRate = Number(targetEntry.rate || 0);
    const billedAmount = Number(targetEntry.totalValue || billedRate * liters);
    const contractRate = liters > 0 ? Math.max(0, billedRate - amount / liters) : billedRate;
    const expectedAmount = Math.max(0, billedAmount - amount);

    await raiseDispute({
      fuelEntryId: targetEntry.id,
      invoiceRef: targetEntry.invoiceNumber,
      lpoRef: targetEntry.lpoNumber,
      truckPlate: targetEntry.truckPlate,
      liters,
      billedRate,
      contractRate,
      billedAmount,
      expectedAmount,
      disputedAmount: amount,
      category,
      notes: notes.trim(),
      attachment: `${targetEntry.lpoNumber || targetEntry.id}.pdf`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Invoice Disputes & Adjustments</h1>
          <p className="text-sm text-slate-400">
            File disputes on fuel entries, track station review progress, and view issued KRA
            Credit Notes
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          style={{ backgroundColor: brand.primaryColor }}
          className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow hover:opacity-90"
        >
          <Plus className="h-4 w-4" /> Raise New Dispute
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Open Disputes</div>
          <div className="mt-1 text-2xl font-bold text-amber-400">{openCount} Pending</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Resolved Disputes</div>
          <div className="mt-1 text-2xl font-bold text-emerald-400">{resolvedCount} Closed</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Total Credit Issued</div>
          <div className="mt-1 text-2xl font-bold text-white">
            KES {totalCreditIssued.toLocaleString()}
          </div>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-slate-800 bg-[#0d1626] p-5"
        >
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Select Disputed Fuel Entry / Invoice
            </label>
            <select
              value={selectedEntryId}
              onChange={(e) => setSelectedEntryId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
            >
              {fuelEntries.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.id} | {f.invoiceNumber} ({f.date} • {f.liters} L • KES{' '}
                  {Number(f.totalValue || 0).toLocaleString()} • {f.truckPlate})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Dispute Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
              >
                <option>03 - Price / Discount Rate Discrepancy</option>
                <option>02 - Volume / Meter Shortage</option>
                <option>01 - Duplicate / Overcharge Billing</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Disputed Amount / Variance (KES)
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={disputedAmount}
                onChange={(e) => setDisputedAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Supporting Evidence / Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => showToast('Attached supporting e-LPO document: eLPO-2026-9421.pdf')}
              className="inline-flex items-center gap-2 rounded-lg border border-dashed border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-slate-300"
            >
              <Upload className="h-3.5 w-3.5 text-sky-400" />
              <span>Attached: eLPO-2026-9421.pdf</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            </button>

            <button
              type="submit"
              style={{ backgroundColor: brand.primaryColor }}
              className="rounded-lg px-5 py-2 text-xs font-semibold text-white shadow hover:opacity-90"
            >
              Submit Dispute for Station Review
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1626]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 bg-[#08101c] text-slate-400">
            <tr>
              <th className="px-4 py-3">Dispute ID</th>
              <th className="px-4 py-3">Date Raised</th>
              <th className="px-4 py-3">Fuel Entry</th>
              <th className="px-4 py-3">Linked e-LPO</th>
              <th className="px-4 py-3">Disputed Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Resolution</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 text-slate-300">
            {disputes.map((d) => (
              <tr key={d.id} className="hover:bg-slate-800/40">
                <td className="px-4 py-3 font-mono font-semibold text-white">{d.id}</td>
                <td className="px-4 py-3">{d.dateRaised}</td>
                <td className="px-4 py-3 font-mono">{d.fuelEntryId}</td>
                <td className="px-4 py-3 font-mono">{d.lpoRef}</td>
                <td className="px-4 py-3 font-semibold text-white">
                  KES {Number(d.disputedAmount || 0).toLocaleString()}
                </td>
                <td className="px-4 py-3">{d.status}</td>
                <td className="px-4 py-3">
                  {d.creditNoteNumber ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          type: 'credit_note',
                          docNumber: d.creditNoteNumber,
                          clientName: d.clientName,
                          truckPlate: d.truckPlate,
                          liters: d.liters,
                          amount: d.disputedAmount,
                          ref: d.id,
                          date: d.dateRaised,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[11px] text-sky-400"
                    >
                      <Download className="h-3 w-3" /> Credit Note {d.creditNoteNumber} PDF
                    </button>
) : (
                    <span className="text-slate-400">Assigned to Station Manager</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}