// src/components/client/ClientStatementsView.jsx
import React, { useState, useMemo } from 'react';
import { Download, Plus, X } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';
import { downloadRecords } from '../../utils/exportData';

export default function ClientStatementsView() {
  const {
    statements,
    outstandingBalance,
    creditLimit,
    brand,
    setPreviewDoc,
    showToast,
    recordPayment,
  } = useFuelGuard();
  const [docTypeFilter, setDocTypeFilter] = useState('All');
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [payment, setPayment] = useState({ amount: '', method: 'Bank EFT/RTGS', reference: '' });
  const [savingPayment, setSavingPayment] = useState(false);

  const filtered = statements.filter(
    (s) => docTypeFilter === 'All' || s.type === docTypeFilter
  );

  const { totalDebits, totalCredits } = useMemo(() => {
    return statements.reduce(
      (acc, row) => ({
        totalDebits: acc.totalDebits + Number(row.debit || 0),
        totalCredits: acc.totalCredits + Number(row.credit || 0),
      }),
      { totalDebits: 0, totalCredits: 0 }
    );
  }, [statements]);

  const submitPayment = async (event) => {
    event.preventDefault();
    const amount = Number(payment.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('Enter a payment amount greater than zero.');
      return;
    }
    setSavingPayment(true);
    try {
      await recordPayment({ ...payment, amount, reference: payment.reference.trim() });
      setPayment({ amount: '', method: 'Bank EFT/RTGS', reference: '' });
      setPaymentOpen(false);
    } finally {
      setSavingPayment(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">
            {brand.clientName} • Statement of Account & eTIMS Invoices
          </h1>
          <p className="text-sm text-slate-400">
            Running ledger & downloadable KRA eTIMS PDFs
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaymentOpen(true)}
            style={{ backgroundColor: brand.primaryColor }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" /> Add Payment
          </button>
          <select
            value={docTypeFilter}
            onChange={(e) => setDocTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0d1626] px-3 py-1.5 text-xs text-white"
          >
            <option value="All">Document Type: All</option>
            <option value="Tax Invoice">Tax Invoice</option>
            <option value="Credit Note">Credit Note</option>
            <option value="Payment">Payment</option>
            <option value="Bank Payment">Bank Payment</option>
            <option value="EFT Payment">EFT Payment</option>
            <option value="M-Pesa Paybill">M-Pesa Paybill</option>
          </select>
          <div className="flex items-center gap-1">
            {['csv', 'json', 'txt'].map((format) => (
              <button
                type="button"
                key={format}
                onClick={() => {
                  downloadRecords(
                    filtered,
                    `${brand.clientName.replace(/[^a-z0-9]+/gi, '-')}-statement`,
                    format
                  );
                  showToast(`Statement exported as ${format.toUpperCase()}.`);
                }}
                style={{ backgroundColor: brand.primaryColor }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold uppercase text-white hover:opacity-90"
              >
                <Download className="h-3 w-3" /> {format}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Total Debits / Invoiced</div>
          <div className="mt-1 text-xl font-bold text-white">
            KES {totalDebits.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Total Credits / Payments</div>
          <div className="mt-1 text-xl font-bold text-emerald-400">
            KES {totalCredits.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-xs text-slate-400">Outstanding Balance</div>
          <div className="mt-1 text-xl font-bold text-sky-400">
            KES {Number(outstandingBalance || 0).toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            Credit Limit: KES {Number(creditLimit || 0).toLocaleString()}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1626]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 bg-[#08101c] text-slate-400">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Reference / Doc #</th>
              <th className="px-4 py-3">LPO / Order #</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Debit (KES)</th>
              <th className="px-4 py-3 text-right">Credit (KES)</th>
              <th className="px-4 py-3 text-right">Balance (KES)</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 text-slate-300">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-slate-800/40">
                <td className="px-4 py-3">{s.date}</td>
                <td className="px-4 py-3 font-mono font-semibold text-white">{s.docRef}</td>
                <td className="px-4 py-3 font-mono">{s.lpoRef}</td>
                <td className="px-4 py-3">{s.type}</td>
                <td className="px-4 py-3">{s.description}</td>
                <td className="px-4 py-3 text-right">
                  {Number(s.debit) > 0 ? Number(s.debit).toLocaleString() : '—'}
                </td>
                <td className="px-4 py-3 text-right text-emerald-400">
                  {Number(s.credit) > 0 ? Number(s.credit).toLocaleString() : '—'}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-white">
                  {Number(s.balance || 0).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  {(s.type === 'Tax Invoice' || s.type === 'Credit Note') && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          type: s.type === 'Credit Note' ? 'credit_note' : 'invoice',
                          docNumber: s.docRef,
                          clientName: brand.clientName,
                          amount: s.debit || s.credit,
                          ref: s.lpoRef,
                          date: s.date,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-sky-400"
                    >
                      <Download className="h-3 w-3" /> PDF
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {paymentOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/60">
          <form
            onSubmit={submitPayment}
            className="h-full w-full max-w-md space-y-5 border-l border-slate-700 bg-[#0d1626] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">Record Payment</h2>
                <p className="text-xs text-slate-400">
                  Payment posts to the statement and reduces the outstanding balance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentOpen(false)}
                aria-label="Close payment drawer"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block text-xs text-slate-300">
              Payment method
              <select
                value={payment.method}
                onChange={(event) => setPayment({ ...payment, method: event.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2.5 text-white"
              >
                <option>Bank EFT/RTGS</option>
                <option>Cash</option>
                <option>M-Pesa</option>
              </select>
            </label>
            <label className="block text-xs text-slate-300">
              Amount (KES)
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={payment.amount}
                onChange={(event) => setPayment({ ...payment, amount: event.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2.5 text-white"
              />
            </label>
            <label className="block text-xs text-slate-300">
              Reference (optional)
              <input
                value={payment.reference}
                onChange={(event) => setPayment({ ...payment, reference: event.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2.5 text-white"
              />
            </label>
            <div className="rounded-lg border border-slate-800 bg-[#08101c] p-3 text-xs text-slate-400">
              Current balance:{' '}
              <strong className="text-white">
                KES {Number(outstandingBalance || 0).toLocaleString()}
              </strong>
            </div>
            <button
              type="submit"
              disabled={savingPayment}
              style={{ backgroundColor: brand.primaryColor }}
              className="w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {savingPayment ? 'Posting…' : 'Post Payment'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}