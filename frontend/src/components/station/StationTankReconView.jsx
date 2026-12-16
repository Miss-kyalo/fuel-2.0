// src/components/station/StationTankReconView.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Upload, CheckCircle2, AlertTriangle, Download, FileText, Gauge } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function StationTankReconView() {
  const { tanks, deliveries, reconcileDelivery, showToast, brand } = useFuelGuard();
  const [selectedDeliveryId, setSelectedDeliveryId] = useState(deliveries[0]?.id || '');
  const [tankFilter, setTankFilter] = useState('All Tanks');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!selectedDeliveryId && deliveries[0]?.id) {
      setSelectedDeliveryId(deliveries[0].id);
    }
  }, [deliveries, selectedDeliveryId]);

  const activeDelivery = useMemo(
    () => deliveries.find((d) => d.id === selectedDeliveryId) || deliveries[0] || null,
    [deliveries, selectedDeliveryId]
  );

  const filteredDeliveries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deliveries.filter((d) => {
      const matchesTank = tankFilter === 'All Tanks' || d.tankId === tankFilter;
      const matchesSearch =
        !q ||
        String(d.invoiceRef || '').toLowerCase().includes(q) ||
        String(d.supplier || '').toLowerCase().includes(q);
      return matchesTank && matchesSearch;
    });
  }, [deliveries, tankFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">
          Tank Reconciliation & Fuel Delivery History
        </h1>
        <p className="text-sm text-slate-400">
          One-Time Supplier Invoice Upload • Automatic Tank Dip Rise Matching (ATG) • Complete
          Delivery & Reconciliation Ledger
        </p>
      </div>

      {activeDelivery && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <Upload className="h-4 w-4 text-sky-400" />
              <span>Upload Supplier Fuel Purchase Invoice</span>
            </div>

            <div
              onClick={() =>
                showToast(`OCR verified: ${activeDelivery.attachment || 'supplier_invoice.pdf'}`)
              }
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-[#08101c] p-6 text-center transition hover:border-sky-500"
            >
              <FileText className="mb-2 h-8 w-8 text-slate-400" />
              <div className="text-xs text-slate-300">
                Drag and drop supplier invoice (PDF/eTIMS)
              </div>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                {activeDelivery.attachment || 'invoice.pdf'} (310 KB)
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-emerald-400">
              <span>✓ OCR Extracted & Verified</span>
              <span className="text-slate-500">100% Confidence</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-5">
            <div className="mb-3 text-sm font-semibold text-white">Extracted Invoice Details</div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-400">Supplier</div>
                <div className="mt-0.5 font-semibold text-white">{activeDelivery.supplier}</div>
              </div>
              <div>
                <div className="text-slate-400">Invoice Ref</div>
                <div className="mt-0.5 font-mono font-semibold text-white">
                  {activeDelivery.invoiceRef}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Delivery Date</div>
                <div className="mt-0.5 font-semibold text-white">{activeDelivery.date}</div>
              </div>
              <div>
                <div className="text-slate-400">Fuel Grade</div>
                <div className="mt-0.5 font-semibold text-white">{activeDelivery.grade}</div>
              </div>
              <div>
                <div className="text-slate-400">Invoiced Volume</div>
                <div className="mt-0.5 font-semibold text-sky-400">
                  {Number(activeDelivery.invoiceLiters || 0).toLocaleString()} L
                </div>
              </div>
              <div>
                <div className="text-slate-400">Total Cost</div>
                <div className="mt-0.5 font-semibold text-white">
                  KES {Number(activeDelivery.totalCost || 0).toLocaleString()}
                </div>
              </div>
            </div>
            <div className="mt-4 rounded-lg border border-slate-800 bg-[#08101c] px-3 py-2 text-xs text-slate-300">
              Target Tank: <strong className="text-white">{activeDelivery.tankId}</strong>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <Gauge className="h-4 w-4 text-emerald-400" />
              <span>Live Tank Dip Rise Match (ATG Probe)</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-400">Opening Dip</div>
                <div className="mt-0.5 font-semibold text-white">
                  {Number(activeDelivery.openingDip || 0).toLocaleString()} L
                </div>
              </div>
              <div>
                <div className="text-slate-400">Post-Delivery Dip</div>
                <div className="mt-0.5 font-semibold text-white">
                  {Number(activeDelivery.postDip || 0).toLocaleString()} L
                </div>
              </div>
              <div>
                <div className="text-slate-400">Physical Tank Rise</div>
                <div className="mt-0.5 font-semibold text-emerald-400">
                  +{Number(activeDelivery.tankRise || 0).toLocaleString()} L
                </div>
              </div>
              <div>
                <div className="text-slate-400">Discrepancy / Variance</div>
                <div
                  className={`mt-0.5 font-semibold ${
                    Number(activeDelivery.variance) < -50 ? 'text-amber-400' : 'text-slate-200'
                  }`}
                >
                  {activeDelivery.variance} L ({activeDelivery.variancePct}%)
                </div>
              </div>
            </div>

            {Number(activeDelivery.variance) < -50 && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Shortage Alert: {activeDelivery.variance} L Under-delivery detected</span>
              </div>
            )}

            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => reconcileDelivery(activeDelivery.id, false)}
                style={{ backgroundColor: brand.primaryColor }}
                className="w-full rounded-lg py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                ✓ Confirm & Reconcile Delivery to {activeDelivery.tankId}
              </button>
              <button
                type="button"
                onClick={() => reconcileDelivery(activeDelivery.id, true)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                Flag Shortage & File Supplier Dispute
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {tanks.map((t) => {
          const cap = Math.max(1, Number(t.capacityLiters || 1));
          const cur = Number(t.currentLiters || 0);
          const pct = ((cur / cap) * 100).toFixed(1);
          return (
            <div key={t.id} className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">{t.name}</span>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                  {t.status}
                </span>
              </div>
              <div className="mt-2 text-lg font-bold text-white">
                {cur.toLocaleString()} L / {Number(t.capacityLiters || 0).toLocaleString()} L ({pct}%)
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  style={{ width: `${Math.min(100, Number(pct))}%`, backgroundColor: brand.secondaryColor }}
                  className="h-full rounded-full transition-all"
                />
              </div>
              <div className="mt-2 text-xs text-slate-400">Last Delivery: {t.lastDelivery}</div>
            </div>
          );
        })}

        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4">
          <div className="text-sm font-semibold text-white">Reconciliation Health</div>
          <div className="mt-2 text-2xl font-bold text-emerald-400">
            98.8% Reconciliation Accuracy
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {deliveries.filter((d) => d.status !== 'Reconciled').length} Open Variance Alert(s)
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1626]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-white">
            Historical Fuel Deliveries & Invoice Records
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Invoice #, Supplier..."
              className="rounded-lg border border-slate-700 bg-[#08101c] px-3 py-1.5 text-xs text-white placeholder-slate-500"
            />
            <select
              value={tankFilter}
              onChange={(e) => setTankFilter(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#08101c] px-3 py-1.5 text-xs text-white"
            >
              <option value="All Tanks">Tank: All Tanks</option>
              {tanks.map((t) => (
                <option key={t.id} value={t.name.split(' - ')[0] || t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => showToast('Exported Delivery & ATG Reconciliation Ledger (CSV/PDF)')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" /> Export Delivery History
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#08101c] text-slate-400">
              <tr>
                <th className="px-4 py-3">Delivery Date</th>
                <th className="px-4 py-3">Invoice # / Ref</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Fuel Grade</th>
                <th className="px-4 py-3">Target Tank</th>
                <th className="px-4 py-3">Invoice Liters</th>
                <th className="px-4 py-3">Tank Rise (ATG)</th>
                <th className="px-4 py-3">Variance</th>
                <th className="px-4 py-3">Total Cost (KES)</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {filteredDeliveries.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => setSelectedDeliveryId(d.id)}
                  className={`cursor-pointer transition hover:bg-slate-800/40 ${
                    activeDelivery?.id === d.id ? 'bg-sky-950/20' : ''
                  }`}
                >
                  <td className="px-4 py-3">{d.date}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-white">{d.invoiceRef}</td>
                  <td className="px-4 py-3">{d.supplier}</td>
                  <td className="px-4 py-3">{d.grade}</td>
                  <td className="px-4 py-3">{d.tankId}</td>
                  <td className="px-4 py-3">{Number(d.invoiceLiters || 0).toLocaleString()} L</td>
                  <td className="px-4 py-3 text-emerald-400">
                    +{Number(d.tankRise || 0).toLocaleString()} L
                  </td>
                  <td
                    className={`px-4 py-3 font-semibold ${
                      Number(d.variance) < -50 ? 'text-amber-400' : 'text-slate-300'
                    }`}
                  >
                    {d.variance} L ({d.variancePct}%)
                  </td>
                  <td className="px-4 py-3 font-semibold text-white">
                    {Number(d.totalCost || 0).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        d.status === 'Reconciled'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {d.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}