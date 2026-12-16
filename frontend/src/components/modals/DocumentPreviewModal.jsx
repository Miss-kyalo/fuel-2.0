// src/components/shared/DocumentPreviewModal.jsx
import React from 'react';
import { X, Download, ShieldCheck, QrCode, CheckCircle2 } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';
import { downloadDocumentReceipt } from '../../utils/exportData';

export default function DocumentPreviewModal() {
  const { previewDoc, setPreviewDoc, brand, showToast } = useFuelGuard();

  if (!previewDoc) return null;

  const isInvoice = previewDoc.type === 'invoice';
  const isCreditNote = previewDoc.type === 'credit_note';

  const totalAmount = Math.max(0, Number(previewDoc.amount ?? 84000) || 0);
  const volumeLiters = Math.max(0, Number(previewDoc.liters ?? 420) || 0);
  const unitRate = Math.max(0, Number(previewDoc.rate ?? 200) || 0);
  const rml = Math.round(volumeLiters * 7.857);
  const netBeforeVat = Math.max(0, Math.round((totalAmount - rml) / 1.16));
  const vat = Math.max(0, totalAmount - rml - netBeforeVat);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-[#0d1626] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#131f35] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <span className="text-sm font-semibold text-white">
              {isCreditNote
                ? `KRA eTIMS Credit Note • ${previewDoc.docNumber}`
                : isInvoice
                ? `KRA eTIMS Tax Invoice • ${previewDoc.docNumber}`
                : `Official Electronic LPO • ${previewDoc.docNumber}`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                downloadDocumentReceipt(previewDoc, brand);
                showToast(`Downloaded ${previewDoc.docNumber} text receipt (prototype).`);
              }}
              style={{ backgroundColor: brand.primaryColor }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
            >
              <Download className="h-3.5 w-3.5" /> Download receipt (.txt)
            </button>
            <button
              type="button"
              onClick={() => setPreviewDoc(null)}
              aria-label="Close document preview"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="max-h-[80vh] overflow-y-auto p-6">
          <div className="rounded-xl bg-white p-6 text-slate-900 shadow-md">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-lg font-extrabold tracking-tight text-slate-900">
                  FUELGUARD • {String(brand.stationName || '').toUpperCase()}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  Station ID: {brand.stationId} • KRA PIN: {brand.stationPin}
                </div>
                <div className="text-xs text-slate-600">
                  Control Unit: VSCU (CU TSCT-01) • Athi River, Kenya
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" /> KRA eTIMS Signed & Verified
                </span>
                <div className="mt-1.5 font-mono text-xs font-bold text-slate-800">
                  {previewDoc.docNumber}
                </div>
                <div className="text-xs text-slate-500">
                  Date: {previewDoc.date || new Date().toLocaleDateString('en-GB')}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-3.5 text-xs">
              <div>
                <div className="font-semibold uppercase text-slate-400">Issued To (Fleet Client)</div>
                <div className="mt-0.5 text-sm font-bold text-slate-900">
                  {previewDoc.clientName || brand.clientName}
                </div>
                <div className="text-slate-600">KRA PIN: {brand.clientPin}</div>
              </div>
              <div className="text-right">
                <div className="font-semibold uppercase text-slate-400">Authorized Vehicle</div>
                <div className="mt-0.5 text-sm font-bold text-slate-900">
                  {previewDoc.truckPlate || 'KDA 111A'}
                </div>
                <div className="text-slate-600">
                  Driver: {previewDoc.driver || 'James Mwangi'} • Ref:{' '}
                  {previewDoc.ref || 'eLPO-2026-9421'}
                </div>
              </div>
            </div>

            <table className="mt-5 w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-300 text-slate-500">
                  <th className="py-2">Description</th>
                  <th className="py-2 text-right">Volume</th>
                  <th className="py-2 text-right">Rate (KES)</th>
                  <th className="py-2 text-right">Total (KES)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-3 font-medium text-slate-800">
                    {isCreditNote
                      ? `Contract Rate Adjustment / Rebate Credit (${previewDoc.ref || 'DISP-0413'})`
                      : `${previewDoc.grade || 'Automotive Diesel (ULSD)'} - Forecourt Dispense`}
                  </td>
                  <td className="py-3 text-right">{volumeLiters} L</td>
                  <td className="py-3 text-right">
                    {isCreditNote ? '2.00' : unitRate.toFixed(2)}
                  </td>
                  <td className="py-3 text-right font-semibold">
                    {isCreditNote ? `- ${totalAmount.toLocaleString()}` : totalAmount.toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>

            {isInvoice && (
              <div className="mt-4 ml-auto w-64 space-y-1 border-t border-slate-200 pt-3 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Taxable Base Amount:</span>
                  <span>KES {netBeforeVat.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>VAT (16%):</span>
                  <span>KES {vat.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Road Maintenance Levy (RML):</span>
                  <span>KES {rml.toLocaleString()}</span>
                </div>
                <div className="flex justify-between border-t border-slate-300 pt-1.5 text-sm font-bold text-slate-900">
                  <span>Total Invoice (KES):</span>
                  <span>KES {totalAmount.toLocaleString()}.00</span>
                </div>
              </div>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-slate-300 bg-slate-100">
                  <QrCode className="h-9 w-9 text-slate-800" />
                </div>
                <div className="text-[11px] text-slate-600">
                  <div className="font-bold text-slate-800">Official KRA eTIMS Verification QR</div>
                  <div>Receipt Signature: 9F8A-22C1-ETIMS-2026</div>
                  <div>Authorized by: {brand.signatoryName}</div>
                </div>
              </div>
              <div className="rounded-full border-2 border-blue-800 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-blue-800">
                FuelGuard Certified
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}