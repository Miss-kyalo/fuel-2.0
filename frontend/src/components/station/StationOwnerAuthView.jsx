import React, { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';
import StationEtimsOnboardingView from './StationEtimsOnboardingView';

export default function StationOwnerAuthView() {
  const { stationAuth, verifyOwnerTemp, resetOwnerPassword, verifyOwner2FA, showToast } =
    useFuelGuard();
  const [ownerEmail, setOwnerEmail] = useState(stationAuth.ownerEmail);
  const [tempPassword, setTempPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (!stationAuth.tempVerified) {
        await verifyOwnerTemp(ownerEmail, tempPassword);
      } else if (!stationAuth.passwordUpdated) {
        if (password.length < 12 || password !== confirmPassword) {
          showToast('Use a matching password with at least 12 characters.');
          return;
        }
        await resetOwnerPassword(password);
      } else if (!stationAuth.twoFactorVerified) {
        if (!/^\d{6}$/.test(code)) {
          showToast('Enter a six-digit authenticator code.');
          return;
        }
        await verifyOwner2FA(code);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const step = !stationAuth.tempVerified ? 1 : !stationAuth.passwordUpdated ? 2 : 3;

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-800 bg-[#0d1626] p-6 shadow-xl">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-sky-500/15 p-3 text-sky-300"><ShieldCheck /></div>
        <div>
          <h1 className="text-xl font-semibold text-white">Station Owner Security Setup</h1>
          <p className="text-xs text-slate-400">Complete all steps to unlock station operations.</p>
        </div>
      </div>
      <ol className="mb-6 grid grid-cols-3 gap-2 text-center text-xs">
        {['Temporary credentials', 'Change password', 'Authenticator 2FA'].map((label, index) => (
          <li
            key={label}
            className={`rounded-lg border p-2 ${step === index + 1 ? 'border-sky-500 bg-sky-500/10 text-white' : 'border-slate-800 text-slate-500'}`}
          >
            <span className="mb-1 block font-bold">Step {index + 1}</span>{label}
          </li>
        ))}
      </ol>

      <form onSubmit={submit} className="space-y-4">
        {!stationAuth.tempVerified && (
          <>
            <label className="block text-xs text-slate-300">
              Owner email
              <input
                type="email"
                required
                value={ownerEmail}
                onChange={(event) => setOwnerEmail(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2.5 text-white"
              />
            </label>
            <label className="block text-xs text-slate-300">
              Temporary password
              <input
                type="password"
                required
                value={tempPassword}
                onChange={(event) => setTempPassword(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2.5 text-white"
              />
            </label>
          </>
        )}
        {stationAuth.tempVerified && !stationAuth.passwordUpdated && (
          <>
            <label className="block text-xs text-slate-300">
              New password (at least 12 characters)
              <input
                type="password"
                minLength={12}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2.5 text-white"
              />
            </label>
            <label className="block text-xs text-slate-300">
              Confirm new password
              <input
                type="password"
                minLength={12}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2.5 text-white"
              />
            </label>
          </>
        )}
        {stationAuth.passwordUpdated && !stationAuth.twoFactorVerified && (
          <>
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              Demo authenticator enrollment. This prototype accepts any six-digit code; it does not provision real TOTP credentials.
            </div>
            <label className="block text-xs text-slate-300">
              6-digit authenticator code
              <input
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2.5 font-mono tracking-[0.4em] text-white"
              />
            </label>
          </>
        )}
        {stationAuth.twoFactorVerified ? (
          <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            <KeyRound className="h-4 w-4" /> Security steps complete. Station tools are unlocked.
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#08101c] p-4">
            <StationEtimsOnboardingView />
          </div>
          </div>
        ) : (
          <button
            disabled={submitting}
            className="w-full rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {submitting ? 'Saving…' : step === 1 ? 'Verify temporary credentials' : step === 2 ? 'Set new password' : 'Verify demo 2FA'}
          </button>
        )}
      </form>
    </div>
  );
}
