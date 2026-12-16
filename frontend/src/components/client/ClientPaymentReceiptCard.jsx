import React, { useState } from 'react';
import { Receipt, CheckCircle2, FileWarning } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function ClientPaymentReceiptCard() {
  const { brand, paymentReceipts, submitPaymentReceipt, showToast } = useFuelGuard();

  const [clientName, setClientName] = useState(brand?.clientName || 'Apex Logistics Ltd');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bankRef, setBankRef] = useState('');
  const [amount, setAmount] = useState('');
  const [proofFile, setProofFile] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);

    if (!proofFile) {
      showToast('Proof of payment upload is required before submitting.');
      return;
    }
    if (!bankRef.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      showToast('Enter a valid bank reference and positive payment amount.');
      return;
    }

    submitPaymentReceipt({
      clientName: clientName.trim() || brand?.clientName,
      date,
      bankRef: bankRef.trim(),
      amount: numericAmount,
      fileName: proofFile.name,
      proofRequired: true,
      proofAttached: true,
    });

    setBankRef('');
    setAmount('');
    setProofFile(null);
  };

  const clientReceipts = (paymentReceipts || []).filter(
    (r) =>
      !brand?.clientName ||
      !r.clientName ||
      r.clientName === brand.clientName ||
      r.clientName === clientName
  );

  return (
    <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0d1626] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Receipt className="h-4 w-4 text-emerald-400" />
          <span>Record Payment & Upload Proof</span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
          <FileWarning className="h-3 w-3" /> Proof of payment required
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
        <label className="text-xs text-slate-300">
          Client Name
          <input
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          />
        </label>

        <label className="text-xs text-slate-300">
          Payment Date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          />
        </label>

        <label className="text-xs text-slate-300">
          Bank / M-Pesa Ref
          <input
            required
            value={bankRef}
            onChange={(e) => setBankRef(e.target.value)}
            placeholder="e.g. FT2635098123"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          />
        </label>

        <label className="text-xs text-slate-300">
          Amount (KES)
          <input
            type="number"
            min="1"
            step="any"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 250000"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          />
        </label>

        <div className="flex flex-col justify-end gap-1.5">
          <label
            className={`cursor-pointer rounded-lg border border-dashed px-3 py-1.5 text-center text-[11px] ${
              proofFile
                ? 'border-emerald-500/50 bg-emerald-950/20 text-emerald-300'
                : 'border-amber-500/40 bg-[#08101c] text-amber-200 hover:text-white'
            }`}
          >
            {proofFile ? `Proof: ${proofFile.name}` : 'Upload Proof * (PNG/JPG/PDF)'}
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.pdf"
              required
              onChange={(e) => setProofFile(e.target.files?.[0] || null)}
              className="sr-only"
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            Submit Payment with Proof
          </button>
        </div>
      </form>

      {clientReceipts.length > 0 && (
        <div className="border-t border-slate-800 pt-3">
          <div className="mb-2 text-xs font-medium text-slate-400">
            Submitted Payments & Proof ({clientReceipts.length})
          </div>
          <div className="space-y-1.5 text-xs">
            {clientReceipts.map((rcpt) => (
              <div
                key={rcpt.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#08101c] px-3 py-2 text-slate-300"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="font-mono text-white">{rcpt.bankRef}</span>
                  <span className="text-slate-400">• {rcpt.date}</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-sky-300">
                    {rcpt.fileName || 'Proof attached'}
                  </span>
                </div>
                <div className="font-semibold text-white">
                  KES {Number(rcpt.amount || 0).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
