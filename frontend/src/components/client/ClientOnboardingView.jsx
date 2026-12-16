import React, { useState } from 'react';
import { ShieldCheck, QrCode, CheckCircle2 } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function ClientOnboardingView() {
  const { brand, activateClientOnboarding, creditLimit, vehicles, setClientTab } = useFuelGuard();
  const [clientName, setClientName] = useState(brand.clientName);
  const [kraPin, setKraPin] = useState(brand.clientPin);
  const [password, setPassword] = useState('FuelGuard@2026');
  const [twoFactorCode, setTwoFactorCode] = useState('482910');

  const handleActivate = async (e) => {
    e.preventDefault();
    await activateClientOnboarding({ clientName, kraPin, twoFactorCode });
    setClientTab('disputes');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">
          Welcome to FuelGuard — Fleet Client Activation
        </h1>
        <p className="text-sm text-slate-400">
          Verify credentials, set secure password, enable 2FA, and review assigned fleet credit &
          vehicles
        </p>
      </div>

      <form
        onSubmit={handleActivate}
        className="space-y-5 rounded-xl border border-slate-800 bg-[#0d1626] p-6"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Company Name</label>
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">KRA PIN</label>
            <input
              value={kraPin}
              onChange={(e) => setKraPin(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">New Secure Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white"
              required
            />
            <div className="mt-1 text-[11px] text-emerald-400">
              ✓ Strong • 12+ chars, symbols
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#08101c] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white p-1">
                <QrCode className="h-10 w-10 text-slate-900" />
              </div>
              <div className="flex-1">
                <div className="text-xs font-semibold text-white">
                  Enable Two-Factor Authentication (2FA)
                </div>
                <input
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  placeholder="6-Digit 2FA Code (e.g. 482910)"
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#0d1626] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#08101c] p-4 text-xs">
          <div className="font-semibold text-white">Assigned Fleet Credit & Vehicles</div>
          <div className="mt-2 flex flex-wrap gap-6 text-slate-300">
            <span>
              Credit Limit: <strong className="text-emerald-400">KES {creditLimit.toLocaleString()}</strong>
            </span>
            <span>
              Discount Rate: <strong className="text-sky-400">KES 2.00 / Liter</strong>
            </span>
            <span>
              Authorized Fleet:{' '}
              <strong className="text-white">
                {vehicles.map((v) => v.plate).join(', ')}
              </strong>
            </span>
          </div>
        </div>

        <button
          type="submit"
          style={{ backgroundColor: brand.primaryColor }}
          className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold text-white shadow hover:opacity-90"
        >
          <ShieldCheck className="h-4 w-4" /> Activate Client Portal & Verify 2FA
        </button>

        {brand.onboarded && (
          <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 ml-4">
            <CheckCircle2 className="h-4 w-4" /> Portal Activated
          </div>
        )}
      </form>
    </div>
  );
}
