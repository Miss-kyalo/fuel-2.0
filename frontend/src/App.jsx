// src/App.jsx
import React from 'react';
import { Building2, Truck, Smartphone, CheckCircle2 } from 'lucide-react';
import { FuelGuardProvider, useFuelGuard } from './context/FuelGuardContext';
import StationPortal from './components/station/StationPortal';
import ClientPortal from './components/client/ClientPortal';
import AttendantPortal from './components/attendant/AttendantPortal';
import DriverCompanionView from './components/driver/DriverCompanionView';
import DocumentPreviewModal from './components/modals/DocumentPreviewModal';
import FuelGuardSignInGate from './components/auth/FuelGuardSignInGate';

function WorkspaceShell() {
  const { activePortal, setActivePortal, brand, toastMessage, apiOnline, cacheAvailable } =
    useFuelGuard();

  const rawStation = brand?.stationName;
  const stationHeading = (typeof rawStation === "symbol" ? "FUELGUARD STATION" : String(rawStation || "FUELGUARD STATION")).toUpperCase();
  const primaryColor = brand?.primaryColor || '#1E3A8A';

  return (
    <div className="min-h-screen bg-[#08101c] text-slate-100">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-slate-800 bg-[#0a1220]/95 px-4 backdrop-blur md:px-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-rose-500" />
            <span className="h-3 w-3 rounded-full bg-amber-400" />
            <span className="h-3 w-3 rounded-full bg-emerald-500" />
          </div>
          <span className="hidden text-xs font-semibold tracking-wide text-slate-300 sm:inline">
            FUELGUARD FULL-STACK WORKSPACE • {stationHeading}
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#08101c] p-1">
          <button
            type="button"
            onClick={() => setActivePortal('station')}
            style={activePortal === 'station' ? { backgroundColor: primaryColor } : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activePortal === 'station'
                ? 'text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" /> Station Portal
          </button>
          <button
            type="button"
            onClick={() => setActivePortal('client')}
            style={activePortal === 'client' ? { backgroundColor: primaryColor } : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activePortal === 'client'
                ? 'text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Truck className="h-3.5 w-3.5" /> Client Portal
          </button>
          <button
            type="button"
            onClick={() => setActivePortal('driver')}
            style={activePortal === 'driver' ? { backgroundColor: primaryColor } : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activePortal === 'driver'
                ? 'text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> Driver Companion
          </button>
            <button
            type="button"
            onClick={() => setActivePortal('attendant')}
            style={activePortal === 'attendant' ? { backgroundColor: primaryColor } : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activePortal === 'attendant'
                ? 'text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> Attendant Companion
          </button>
        </div>
      </header>

      {(!apiOnline || !cacheAvailable) && (
        <div
          className={`px-4 py-2 text-center text-xs ${
            apiOnline ? 'bg-amber-500/15 text-amber-200' : 'bg-rose-500/15 text-rose-200'
          }`}
        >
          {!apiOnline
            ? 'Backend unavailable — showing cached demo data. Changes may not sync to the server.'
            : 'Local cache unavailable — workspace changes will not survive a reload while offline.'}
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[#0d1626] px-4 py-3 text-xs font-medium text-emerald-300 shadow-2xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {activePortal === 'station' && <StationPortal />}
      {activePortal === 'client' && <ClientPortal />}
      {activePortal === 'driver' && <DriverCompanionView />}
      {activePortal === 'attendant' && <AttendantPortal />}

      <DocumentPreviewModal />
    </div>
  );
}

export default function App() {
  return (
    <FuelGuardProvider>
      <FuelGuardSignInGate>
        <WorkspaceShell />
      </FuelGuardSignInGate>
    </FuelGuardProvider>
  );
}