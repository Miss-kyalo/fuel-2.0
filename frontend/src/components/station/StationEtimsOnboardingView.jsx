// src/components/station/StationEtimsOnboardingView.jsx
import React, { useState, useEffect } from 'react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function StationEtimsOnboardingView() {
  const { etimsConfig, saveEtimsOnboarding, tanks, addTank, addPump } = useFuelGuard();
  const [draft, setDraft] = useState(etimsConfig);
  const [tank, setTank] = useState({
    name: 'Tank 3 - Diesel',
    grade: 'Diesel',
    capacityLiters: '20000',
    currentLiters: '0',
    probeChannel: 'ATG-CH-03',
  });
  const [pump, setPump] = useState({
    nozzle: 'Nozzle A',
    grade: 'Diesel',
    tankId: tanks[0]?.id || '',
    controllerPort: 'Loop-05',
  });

  useEffect(() => {
    setDraft(etimsConfig);
  }, [etimsConfig]);

  useEffect(() => {
    if (!pump.tankId && tanks[0]?.id) {
      setPump((prev) => ({ ...prev, tankId: tanks[0].id }));
    }
  }, [tanks, pump.tankId]);

  const submitTank = async (event) => {
    event.preventDefault();
    await addTank(tank);
  };
  const submitPump = async (event) => {
    event.preventDefault();
    await addPump(pump);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-white">KRA eTIMS & Forecourt Setup</h1>
        <p className="text-xs text-slate-400">
          Configure station identifiers, controller pairing, tank probes, and pump/nozzle mappings.
        </p>
      </div>
      <details className="rounded-xl border border-slate-800 bg-[#0d1626] p-4 text-xs text-slate-300">
        <summary className="cursor-pointer font-semibold text-white">
          Show installation checklist
        </summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          <li>
            Confirm station KRA PIN, branch office, and VSCU/OSCU mode with your authorized
            integrator.
          </li>
          <li>Install and secure the forecourt edge controller on the station network.</li>
          <li>Pair each ATG channel with its physical storage tank and verify a measured dip.</li>
          <li>
            Map each pump/nozzle loop to its fuel grade and source tank; test in a non-production
            environment.
          </li>
          <li>
            Complete official KRA and equipment-vendor commissioning before processing real
            transactions.
          </li>
        </ol>
      </details>

      <section className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-100">
        Demo only: this screen stores local prototype configuration. It does not enroll with KRA,
        connect to VSCU/OSCU, or control physical pumps.
      </section>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          saveEtimsOnboarding(draft);
        }}
        className="grid gap-3 rounded-xl border border-slate-800 bg-[#0d1626] p-5 sm:grid-cols-2"
      >
        {[
          ['taxpayerPin', 'Station KRA PIN'],
          ['branchId', 'Branch office ID'],
          ['controlUnitSerial', 'Control unit serial'],
          ['edgeControllerIp', 'Edge controller address'],
          ['protocol', 'Forecourt protocol'],
        ].map(([field, label]) => (
          <label key={field} className="text-xs text-slate-300">
            {label}
            <input
              required
              value={draft[field] || ''}
              onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
            />
          </label>
        ))}
        <label className="text-xs text-slate-300">
          Integration mode
          <select
            value={draft.integrationMode}
            onChange={(event) => setDraft({ ...draft, integrationMode: event.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          >
            <option value="VSCU">VSCU</option>
            <option value="OSCU">OSCU</option>
          </select>
        </label>
        <button
          type="submit"
          className="self-end rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white"
        >
          Save demo configuration
        </button>
      </form>

      <div className="grid gap-4 lg:grid-cols-2">
        <form
          onSubmit={submitTank}
          className="space-y-3 rounded-xl border border-slate-800 bg-[#0d1626] p-5"
        >
          <h2 className="text-sm font-semibold text-white">Add tank / ATG probe</h2>
          {[
            ['name', 'Tank name'],
            ['grade', 'Fuel grade'],
            ['capacityLiters', 'Capacity (L)'],
            ['currentLiters', 'Current volume (L)'],
            ['probeChannel', 'ATG probe channel'],
          ].map(([field, label]) => (
            <label key={field} className="block text-xs text-slate-300">
              {label}
              <input
                required
                value={tank[field]}
                type={field.includes('Liters') ? 'number' : 'text'}
                min={field.includes('Liters') ? '0' : undefined}
                onChange={(event) => setTank({ ...tank, [field]: event.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
              />
            </label>
          ))}
          <button
            type="submit"
            className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Add tank
          </button>
          <div className="text-[11px] text-slate-400">
            {tanks.length} tanks currently configured.
          </div>
        </form>

        <form
          onSubmit={submitPump}
          className="space-y-3 rounded-xl border border-slate-800 bg-[#0d1626] p-5"
        >
          <h2 className="text-sm font-semibold text-white">Map pump / nozzle</h2>
          <label className="block text-xs text-slate-300">
            Source tank
            <select
              required
              value={pump.tankId}
              onChange={(event) => setPump({ ...pump, tankId: event.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
            >
              {tanks.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-slate-300">
            Fuel grade
            <select
              value={pump.grade}
              onChange={(event) => setPump({ ...pump, grade: event.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
            >
              <option>Diesel</option>
              <option>Super Petrol</option>
            </select>
          </label>
          <label className="block text-xs text-slate-300">
            Nozzle
            <select
              value={pump.nozzle}
              onChange={(event) => setPump({ ...pump, nozzle: event.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
            >
              <option>Nozzle A</option>
              <option>Nozzle B</option>
              <option>Nozzle C</option>
            </select>
          </label>
          <label className="block text-xs text-slate-300">
            Controller loop/port
            <input
              value={pump.controllerPort}
              onChange={(event) => setPump({ ...pump, controllerPort: event.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Add pump mapping
          </button>
        </form>
      </div>
    </div>
  );
}