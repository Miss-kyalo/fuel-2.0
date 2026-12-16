// src/components/client/ClientLpoGeneratorView.jsx
import React, { useState } from 'react';
import { Upload, CheckCircle2, FileText, Download } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function ClientLpoGeneratorView() {
  const { lpos, createLpo, brand, setPreviewDoc, showToast } = useFuelGuard();
  const [truckPlate, setTruckPlate] = useState('KDA 111A');
  const [driver, setDriver] = useState('James Mwangi');
  const [grade, setGrade] = useState('Diesel');
  const [authorizedLiters, setAuthorizedLiters] = useState(420);
  const [rate, setRate] = useState(200);
  const [route, setRoute] = useState('Nairobi - Mombasa transit fueling');

  const litersNum = Number(authorizedLiters);
  const rateNum = Number(rate);
  const estimatedValue =
    Number.isFinite(litersNum) && Number.isFinite(rateNum) && litersNum > 0 && rateNum > 0
      ? litersNum * rateNum
      : 0;

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (
      !truckPlate.trim() ||
      !driver.trim() ||
      !Number.isFinite(litersNum) ||
      litersNum <= 0 ||
      !Number.isFinite(rateNum) ||
      rateNum <= 0
    ) {
      showToast('Enter valid truck plate, driver, positive liters, and unit rate.');
      return;
    }
    await createLpo({
      truckPlate: truckPlate.trim().toUpperCase(),
      driver: driver.trim(),
      grade,
      authorizedLiters: litersNum,
      rate: rateNum,
      route: route.trim(),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">
          Electronic LPO (e-LPO) Generator & Fuel Requests
        </h1>
        <p className="text-sm text-slate-400">
          Convert paper LPO scans or issue digitally signed electronic LPOs directly to Station
          Forecourt Dispatch
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 rounded-xl border border-slate-800 bg-[#0d1626] p-5 lg:col-span-2">
          <div
            onClick={() =>
              showToast('OCR Extracted: paper_lpo_77182.pdf → KDA 111A • 420 L Diesel')
            }
            className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-slate-700 bg-[#08101c] p-4"
          >
            <div className="flex items-center gap-3">
              <Upload className="h-6 w-6 text-sky-400" />
              <div>
                <div className="text-xs font-semibold text-white">
                  One-Time Paper LPO Scan to Digital Form (PDF / JPG)
                </div>
                <div className="text-[11px] text-slate-400">
                  Attached: paper_lpo_77182.pdf (142 KB) • Auto-extracts Truck ID, Volume & KRA PIN
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> OCR Verified
            </span>
          </div>

          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Truck Plate Number</label>
                <input
                  value={truckPlate}
                  onChange={(e) => setTruckPlate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Authorized Driver Name</label>
                <input
                  value={driver}
                  onChange={(e) => setDriver(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Fuel Grade</label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
                >
                  <option value="Diesel">Diesel (ULSD)</option>
                  <option value="Super Petrol">Super Petrol</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Authorized Volume (Liters)
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={authorizedLiters}
                  onChange={(e) => setAuthorizedLiters(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Contract Price per Liter (KES)
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Estimated Total Value</label>
                <div className="rounded-lg border border-slate-800 bg-[#08101c] px-3 py-2 text-xs font-bold text-emerald-400">
                  KES {estimatedValue.toLocaleString()}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">Route / Purpose Notes</label>
              <input
                value={route}
                onChange={(e) => setRoute(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              style={{ backgroundColor: brand.primaryColor }}
              className="inline-flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-semibold text-white shadow hover:opacity-90"
            >
              <FileText className="h-4 w-4" /> Generate & Issue Electronic e-LPO
            </button>
          </form>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0d1626] p-5">
          <h2 className="text-sm font-semibold text-white">Active Fuel Requests (e-LPOs)</h2>
          {lpos.map((l) => (
            <div
              key={l.id}
              className="rounded-xl border border-slate-800 bg-[#08101c] p-3.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-sky-400">{l.id}</span>
                <span className="font-semibold text-white">{l.authorizedLiters} L</span>
              </div>
              <div className="mt-1 text-slate-300">
                {l.truckPlate} • {l.driver}
              </div>
              <div className="mt-0.5 text-[11px] text-emerald-400">{l.status}</div>
              <button
                type="button"
                onClick={() =>
                  setPreviewDoc({
                    type: 'elpo',
                    docNumber: l.id,
                    clientName: l.clientName,
                    truckPlate: l.truckPlate,
                    driver: l.driver,
                    grade: l.grade,
                    liters: l.authorizedLiters,
                    rate: l.rate,
                    amount: l.totalValue,
                    date: l.createdAt,
                  })
                }
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 py-1.5 text-[11px] text-slate-200 hover:bg-slate-700"
              >
                <Download className="h-3 w-3" /> Download e-LPO PDF
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}