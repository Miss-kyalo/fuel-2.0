import React, { useState } from 'react';
import { Check, Upload, ShieldCheck, Sliders, Palette } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function BrandSettingsView() {
  const { brand, updateBrand, showToast } = useFuelGuard();
  const [draft, setDraft] = useState(brand);

  const handleSave = () => {
    updateBrand(draft);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Station & Client Brand Settings</h1>
          <p className="text-sm text-slate-400">
            Workspace Settings • Identity & Custom Branding • KRA eTIMS Document Headers
          </p>
        </div>
        <button
          onClick={handleSave}
          style={{ backgroundColor: draft.primaryColor }}
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white shadow-lg transition hover:opacity-90"
        >
          <Check className="h-4 w-4" /> Apply & Save Brand Theme Across Portals
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 rounded-xl border border-slate-800 bg-[#0d1626] p-5 lg:col-span-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <Palette className="h-4 w-4 text-sky-400" />
            <span>Station & Client Brand Identity</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Station Entity Name</label>
              <input
                value={draft.stationName}
                onChange={(e) => setDraft({ ...draft, stationName: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Station KRA PIN</label>
              <input
                value={draft.stationPin}
                onChange={(e) => setDraft({ ...draft, stationPin: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Fleet Client Name</label>
              <input
                value={draft.clientName}
                onChange={(e) => setDraft({ ...draft, clientName: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Authorized Signatory</label>
              <input
                value={draft.signatoryName}
                onChange={(e) => setDraft({ ...draft, signatoryName: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-800 bg-[#08101c] p-3">
              <label className="mb-2 block text-xs text-slate-400">Primary Brand Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={draft.primaryColor}
                  onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                  className="h-9 w-12 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="font-mono text-xs font-semibold text-white">
                  {draft.primaryColor.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#08101c] p-3">
              <label className="mb-2 block text-xs text-slate-400">Secondary Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={draft.secondaryColor}
                  onChange={(e) => setDraft({ ...draft, secondaryColor: e.target.value })}
                  className="h-9 w-12 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="font-mono text-xs font-semibold text-white">
                  {draft.secondaryColor.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#08101c] p-3">
              <label className="mb-2 block text-xs text-slate-400">Accent / Verified Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                  className="h-9 w-12 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="font-mono text-xs font-semibold text-white">
                  {draft.accentColor.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-slate-800 pt-4 text-sm text-slate-300">
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={draft.includeQrHeader}
                onChange={(e) => setDraft({ ...draft, includeQrHeader: e.target.checked })}
                className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-sky-500"
              />
              <span>Include KRA PIN & QR Verification Code on Header</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={draft.autoEmbedSignatures}
                onChange={(e) => setDraft({ ...draft, autoEmbedSignatures: e.target.checked })}
                className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-sky-500"
              />
              <span>Auto-embed Authorized Digital Signatures on e-LPOs & Credit Notes</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={draft.displayCreditSummary}
                onChange={(e) => setDraft({ ...draft, displayCreditSummary: e.target.checked })}
                className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-sky-500"
              />
              <span>Display Credit Limit & Available Balance Summary on Client e-LPOs</span>
            </label>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Live Brand Preview Card
              </span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                Co-branded Active
              </span>
            </div>

            <div
              style={{ borderColor: draft.secondaryColor }}
              className="rounded-xl border bg-[#08101c] p-4"
            >
              <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                <div
                  style={{ backgroundColor: draft.primaryColor }}
                  className="flex h-10 w-10 items-center justify-center rounded-lg font-bold text-white"
                >
                  FG
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{draft.clientName}</div>
                  <div className="text-xs text-slate-400">{draft.stationName}</div>
                </div>
              </div>
              <div className="mt-3 space-y-2">
                <div className="text-xs text-slate-400">Available Fleet Credit Balance</div>
                <div className="text-2xl font-bold text-white">KES 830,000</div>
                <span
                  style={{
                    backgroundColor: `${draft.accentColor}22`,
                    color: draft.accentColor,
                  }}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> KRA eTIMS Verified
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => showToast('Logo asset verified: fuelguard_cobrand_logo.svg')}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 py-2 text-xs text-slate-200 hover:bg-slate-700"
            >
              <Upload className="h-3.5 w-3.5" /> Upload Station / Client Logo
            </button>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
              <Sliders className="h-4 w-4 text-amber-400" />
              <span>Operational Thresholds</span>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Wet-Stock Shrinkage Alert Threshold (Liters)
                </label>
                <input
                  type="number"
                  value={draft.alertThresholdLiters}
                  onChange={(e) =>
                    setDraft({ ...draft, alertThresholdLiters: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Auto-Flag Delivery Variance Tolerance (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={draft.varianceAlertPercent}
                  onChange={(e) =>
                    setDraft({ ...draft, varianceAlertPercent: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
