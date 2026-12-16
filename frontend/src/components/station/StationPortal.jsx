import ReceivedCashReconView from "./ReceivedCashReconView";
import React from 'react';
import {
  Activity,
  Building2,
  Cpu,
  Database,
  FileCheck2,
  FileText,
  Landmark,
  Smartphone,
  Lock,
  ShieldCheck,
  MessageSquareWarning,
  Palette,
} from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';
import StationOwnerAuthView from './StationOwnerAuthView';
import StationEtimsOnboardingView from './StationEtimsOnboardingView';
import LiveForecourtControlView from './LiveForecourtControlView';
import StationLposQueueView from './StationLposQueueView';
import StationTankReconView from './StationTankReconView';
import BankReconciliationView from './BankReconciliationView';
import MpesaQrReconView from './MpesaQrReconView';
import StationDisputesView from './StationDisputesView';
import BrandSettingsView from '../shared/BrandSettingsView';
import FirstPasswordModal from '../modals/FirstPasswordModal';
import StationAttendantView from './StationAttendantView';

export default function StationPortal() {
  const {
    stationTab,
    setStationTab,
    stationAuth,
    brand,
    disputes,
    bankMatches,
    lpos,
    fuelEntries,
    setPreviewDoc,
    etimsConfig,
  } = useFuelGuard();

  const openDisputes = disputes.filter((dispute) => dispute.status === 'Under Review').length;
  const pendingBankMatches = bankMatches.filter((item) => item.status !== 'Confirmed & Posted').length;
  const readyLposCount = lpos.filter((lpo) => lpo.status !== 'Dispensed & Invoiced').length;
  const navItems = [
    { id: 'live-forecourt', label: 'Live Forecourt Pumps', icon: Activity },
    { id: 'attendant', label: 'Attendant LPO Check', icon: ShieldCheck },
    { id: 'lpos-queue', label: 'All e-LPO Fuel Requests', icon: FileText, badge: readyLposCount },
    { id: 'etims-onboarding', label: 'KRA eTIMS & Tank/Pump Setup', icon: Cpu },
    { id: 'tank-recon', label: 'Wet-Stock / Tank Recon', icon: Database },
    { id: 'bank-recon', label: 'Bank Reconciliation', icon: Landmark, badge: pendingBankMatches },
    { id: 'mpesa-qr-recon', label: 'M-Pesa QR & Recon', icon: Smartphone },
    { id: 'disputes', label: 'Disputes & Credit Notes', icon: MessageSquareWarning, badge: openDisputes },
    { id: 'etims', label: 'eTIMS Invoices', icon: FileCheck2 },
    { id: 'owner-2fa', label: 'Owner 1st Login & 2FA', icon: Lock },
    { id: 'brand', label: 'Brand Settings', icon: Palette },
  ];

  const view = !stationAuth.twoFactorVerified && stationTab !== 'owner-2fa'
    ? <StationOwnerAuthView />
    : stationTab === 'live-forecourt'
      ? <LiveForecourtControlView />
      : stationTab === 'attendant'
        ? <StationAttendantView />
      : stationTab === 'lpos-queue'
        ? <StationLposQueueView />
        : stationTab === 'etims-onboarding'
          ? <StationEtimsOnboardingView />
          : stationTab === 'tank-recon'
            ? <StationTankReconView />
            :stationTab === 'received-cash' ? <ReceivedCashReconView /> :  stationTab === 'bank-recon'
              ? <BankReconciliationView />
              : stationTab === 'mpesa-qr-recon'
                ? <MpesaQrReconView />
              : stationTab === 'disputes'
                ? <StationDisputesView />
                : stationTab === 'owner-2fa'
                  ? <StationOwnerAuthView />
                  : stationTab === 'brand'
                    ? <BrandSettingsView />
                    : (
                      <div className="space-y-4">
                        <h1 className="text-xl font-semibold text-white">KRA eTIMS Tax Invoice & Credit Note Manager</h1>
                        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0d1626]">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-slate-800 bg-[#08101c] text-slate-400"><tr>
                              <th className="px-4 py-3">Date</th><th className="px-4 py-3">Invoice #</th><th className="px-4 py-3">Client</th><th className="px-4 py-3">Volume</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Action</th>
                            </tr></thead>
                            <tbody className="divide-y divide-slate-800 text-slate-300">
                              {fuelEntries.map((entry) => (
                                <tr key={entry.id}>
                                  <td className="px-4 py-3">{entry.date}</td>
                                  <td className="px-4 py-3 font-mono text-white">{entry.invoiceNumber}</td>
                                  <td className="px-4 py-3">{entry.clientName}</td>
                                  <td className="px-4 py-3">{entry.liters} L</td>
                                  <td className="px-4 py-3">KES {Number(entry.totalValue).toLocaleString()}</td>
                                  <td className="px-4 py-3"><button onClick={() => setPreviewDoc({ type: 'invoice', docNumber: entry.invoiceNumber, clientName: entry.clientName, truckPlate: entry.truckPlate, driver: entry.driver, grade: entry.grade, liters: entry.liters, rate: entry.rate, amount: entry.totalValue, ref: entry.lpoNumber, date: entry.date })} className="text-sky-300">View invoice</button></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)]">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0a1220] p-4 md:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <div style={{ backgroundColor: brand.primaryColor }} className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white">FG</div>
          <div><div className="text-sm font-bold text-white">FuelGuard</div><div className="text-[11px] text-slate-400">Station Operations & Billing</div></div>
        </div>
        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = stationTab === item.id;
            return (
              <button key={item.id} onClick={() => setStationTab(item.id)} style={active ? { backgroundColor: `${brand.primaryColor}33` } : undefined} className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-medium transition ${active ? 'border border-sky-500/40 text-white' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}>
                <span className="flex items-center gap-2.5"><Icon className="h-4 w-4 text-sky-400" />{item.label}</span>
                {item.badge > 0 && <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">{item.badge}</span>}
              </button>
            );
          })}
        </nav>
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-3 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-slate-200"><Building2 className="h-3.5 w-3.5 text-emerald-400" />Integration status (demo)</div>
          <div className="mt-1 text-[11px] text-slate-400">PIN: {brand.stationPin} · {etimsConfig.integrationMode}</div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-5 md:p-7">
        <div className="mb-4 flex gap-2 overflow-x-auto pb-2 md:hidden">
          {navItems.map((item) => (
            <button key={item.id} onClick={() => setStationTab(item.id)} className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium ${stationTab === item.id ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'}`}>{item.label}</button>
          ))}
        </div>
        {!stationAuth.twoFactorVerified && stationTab !== 'owner-2fa' && (
          <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">Station operations remain locked until owner setup is complete.</div>
        )}
        {view}
      </main>
    </div>
  );
}
