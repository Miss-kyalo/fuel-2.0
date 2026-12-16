// src/components/client/ClientPortal.jsx
import React, { useMemo } from 'react';
import {
  UserCheck,
  FileText,
  Receipt,
  MessageSquareWarning,
  Palette,
  Truck,
} from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';
import ClientOnboardingView from './ClientOnboardingView';
import ClientDisputesView from './ClientDisputesView';
import ClientLpoGeneratorView from './ClientLpoGeneratorView';
import ClientStatementsView from './ClientStatementsView';
import BrandSettingsView from '../shared/BrandSettingsView';
import ClientFleetView from './ClientFleetView';

function getClientInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ClientPortal() {
  const { clientTab, setClientTab, brand, disputes, creditLimit, outstandingBalance } =
    useFuelGuard();

  const openDisputes = disputes.filter((d) => d.status === 'Under Review').length;
  const availableCredit = Math.max(
    0,
    Number(creditLimit || 0) - Number(outstandingBalance || 0)
  );
  const initials = useMemo(() => getClientInitials(brand?.clientName), [brand?.clientName]);

  const navItems = [
    { id: 'onboarding', label: 'Client Onboarding & 2FA', icon: UserCheck },
    { id: 'elpos', label: 'Request Fuel (e-LPOs)', icon: FileText },
    { id: 'fleet', label: 'Authorized Fleet & Limits', icon: Truck },
    { id: 'statements', label: 'Statements & Invoices', icon: Receipt },
    {
      id: 'disputes',
      label: 'Disputes & Credit Notes',
      icon: MessageSquareWarning,
      badge: openDisputes,
    },
    { id: 'brand', label: 'Brand Settings', icon: Palette },
  ];

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col md:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-800 bg-[#0a1220] p-4 md:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <div
            style={{ backgroundColor: brand.secondaryColor }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white"
          >
            {initials}
          </div>
          <div>
            <div className="text-sm font-bold text-white">{brand.clientName}</div>
            <div className="text-[11px] text-slate-400">Fleet Client Portal</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = clientTab === item.id;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => setClientTab(item.id)}
                style={active ? { backgroundColor: `${brand.primaryColor}33` } : undefined}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-medium transition ${
                  active
                    ? 'border border-sky-500/40 text-white'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 text-sky-400" />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-3 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-slate-200">
            <Truck className="h-3.5 w-3.5 text-sky-400" />
            <span>Fleet Credit Available</span>
          </div>
          <div className="mt-1 text-sm font-bold text-emerald-400">
            KES {availableCredit.toLocaleString()}
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-5 md:p-7">
        <div className="mb-4 flex gap-2 overflow-x-auto pb-2 md:hidden">
          {navItems.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setClientTab(item.id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium ${
                clientTab === item.id
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {clientTab === 'onboarding' && <ClientOnboardingView />}
        {clientTab === 'disputes' && <ClientDisputesView />}
        {clientTab === 'elpos' && <ClientLpoGeneratorView />}
        {clientTab === 'fleet' && <ClientFleetView />}
        {clientTab === 'statements' && <ClientStatementsView />}
        {clientTab === 'brand' && <BrandSettingsView />}
      </main>
    </div>
  );
}