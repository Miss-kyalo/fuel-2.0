import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import {
getTrustedDevicePreference,
loadUserPreferences,
saveUserPreferences,
setTrustedDevicePreference,
} from '../../utils/userPreferences';

export default function FuelGuardSignInGate({ onAuthenticated, children }) {
const trustedDevice = getTrustedDevicePreference();
const savedPrefs = loadUserPreferences(trustedDevice?.identifier || 'default');

const [isSignedIn, setIsSignedIn] = useState(false);
const [identifier, setIdentifier] = useState(
trustedDevice?.identifier || savedPrefs.lastLoginEmail || ''
);
const [password, setPassword] = useState('');
const [showPassword, setShowPassword] = useState(false);
const [rememberDevice, setRememberDevice] = useState(Boolean(trustedDevice?.trusted));
const [rememberPrefs, setRememberPrefs] = useState(true);
const [error, setError] = useState('');

useEffect(() => {
if (identifier) {
  const prefs = loadUserPreferences(identifier.trim().toLowerCase());
  if (prefs.lastLoginEmail && !identifier) {
    setIdentifier(prefs.lastLoginEmail);
  }
}
}, [identifier]);

if (isSignedIn) {
return <>{children}</>;
}

function handleSubmit(e) {
e.preventDefault();
const cleanId = identifier.trim();
if (!cleanId || !password) {
  setError('Enter your email or username and password to continue.');
  return;
}

const profileKey = cleanId.toLowerCase();
setTrustedDevicePreference(rememberDevice, rememberDevice ? cleanId : '');

if (rememberPrefs) {
  saveUserPreferences(profileKey, {
    lastLoginEmail: cleanId,
    rememberDevice,
  });
}

setError('');
setPassword('');
setIsSignedIn(true);
if (typeof onAuthenticated === 'function') {
  onAuthenticated({ identifier: cleanId, rememberDevice });
}
}

return (
<div className="min-h-screen w-full bg-[#040914] text-slate-100 flex flex-col items-center justify-center px-4 py-10">
  <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#081224]/95 shadow-2xl overflow-hidden">
    <div className="px-6 pt-7 pb-5 border-b border-slate-800/80 text-center bg-gradient-to-b from-sky-500/10 to-transparent">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/20 text-sky-300 text-xs font-semibold tracking-wider uppercase mb-3">
        <ShieldCheck className="w-4 h-4" />
        FuelGuard 2.0
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-white">Sign in to FuelGuard</h1>
      <p className="mt-1 text-sm text-slate-400">
        Authenticate first to unlock station operations, billing, and reconciliation.
      </p>
    </div>

    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      {error ? (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {error}
        </div>
      ) : null}

      <div>
        <label htmlFor="fg-login-id" className="block text-xs font-medium text-slate-300 mb-1.5">
          Email or Username
        </label>
        <input
          id="fg-login-id"
          name="username"
          type="text"
          autoComplete="username"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="name@fuelguard.com"
          className="w-full rounded-lg border border-slate-700 bg-[#050c18] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="fg-login-password" className="block text-xs font-medium text-slate-300 mb-1.5">
          Password
        </label>
        <div className="relative">
          <input
            id="fg-login-password"
            name="current-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="w-full rounded-lg border border-slate-700 bg-[#050c18] pl-3.5 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-200"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 pt-1 text-xs text-slate-300">
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rememberDevice}
            onChange={(e) => setRememberDevice(e.target.checked)}
            className="rounded border-slate-600 bg-[#050c18] text-sky-500 focus:ring-sky-500"
          />
          <span>Remember this device</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rememberPrefs}
            onChange={(e) => setRememberPrefs(e.target.checked)}
            className="rounded border-slate-600 bg-[#050c18] text-sky-500 focus:ring-sky-500"
          />
          <span>Remember my workspace preferences</span>
        </label>
      </div>

      <button
        type="submit"
        className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm py-2.5 px-4 transition-colors"
      >
        <Lock className="w-4 h-4" />
        Sign In
      </button>
    </form>

    <div className="px-6 py-3.5 bg-[#050c18] border-t border-slate-800/80 text-center text-xs text-slate-400">
      Protected session gate • Password autofill supported via browser
    </div>
  </div>
</div>
);
}
