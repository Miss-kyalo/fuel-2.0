// src/components/client/ClientFleetView.jsx
import React, { useState } from 'react';
import { Fuel, Plus, Truck } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

const DEFAULT_DIESEL_RATE = 200;

export default function ClientFleetView() {
  const { vehicles, addVehicle, createLpo, showToast } = useFuelGuard();
  const [draft, setDraft] = useState({ plate: '', type: '', driver: '', dailyLimit: 500 });
  const [submitting, setSubmitting] = useState(false);

  const submitVehicle = async (event) => {
    event.preventDefault();
    const plate = draft.plate.trim().toUpperCase();
    const driver = draft.driver.trim();
    const dailyLimit = Number(draft.dailyLimit);
    if (!plate || !driver || !Number.isFinite(dailyLimit) || dailyLimit <= 0) {
      showToast('Enter a valid vehicle plate, driver name, and positive daily limit.');
      return;
    }
    setSubmitting(true);
    try {
      await addVehicle({
        ...draft,
        plate,
        type: draft.type.trim() || 'Fleet Vehicle',
        driver,
        dailyLimit,
      });
      setDraft({ plate: '', type: '', driver: '', dailyLimit: 500 });
    } finally {
      setSubmitting(false);
    }
  };

  const requestFuel = async (vehicle) => {
    const remaining = Math.max(0, Number(vehicle.dailyLimit) - Number(vehicle.usedToday || 0));
    if (remaining <= 0) {
      showToast(`${vehicle.plate} has reached its daily fuel limit.`);
      return;
    }
    await createLpo({
      truckPlate: vehicle.plate,
      driver: vehicle.driver,
      grade: 'Diesel',
      authorizedLiters: Math.min(420, remaining),
      rate: DEFAULT_DIESEL_RATE,
      route: 'Fleet fuel request',
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-white">Authorized Fleet Vehicles & Limits</h1>
        <p className="text-xs text-slate-400">
          Monitor daily fuel usage and create e-LPO requests within vehicle limits.
        </p>
      </div>
      <form
        onSubmit={submitVehicle}
        className="grid gap-3 rounded-xl border border-slate-800 bg-[#0d1626] p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        {[
          ['plate', 'Vehicle plate'],
          ['type', 'Vehicle type'],
          ['driver', 'Driver name'],
          ['dailyLimit', 'Daily limit (L)'],
        ].map(([field, label]) => (
          <label key={field} className="text-xs text-slate-300">
            {label}
            <input
              required
              min={field === 'dailyLimit' ? 1 : undefined}
              type={field === 'dailyLimit' ? 'number' : 'text'}
              value={draft[field]}
              onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
            />
          </label>
        ))}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-1.5 self-end rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          <Plus className="h-4 w-4" /> Add vehicle
        </button>
      </form>
      <div className="grid gap-4 lg:grid-cols-2">
        {vehicles.map((vehicle) => {
          const used = Number(vehicle.usedToday || 0);
          const limit = Math.max(1, Number(vehicle.dailyLimit || 1));
          const percent = Math.min(100, (used / limit) * 100);
          return (
            <article
              key={vehicle.plate}
              className="rounded-xl border border-slate-800 bg-[#0d1626] p-5"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-sky-500/10 p-2 text-sky-300">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-white">{vehicle.plate}</h2>
                    <p className="text-xs text-slate-400">
                      {vehicle.type} · {vehicle.driver}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-emerald-300">{vehicle.status}</span>
              </div>
              <div className="mt-5 flex justify-between text-xs">
                <span className="text-slate-400">Today's usage</span>
                <span className="font-semibold text-white">
                  {used} / {Number(vehicle.dailyLimit || 0)} L
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full ${percent >= 90 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => requestFuel(vehicle)}
                disabled={used >= Number(vehicle.dailyLimit || 0)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Fuel className="h-3.5 w-3.5" /> Create e-LPO
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}