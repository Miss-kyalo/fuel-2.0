import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Download, FileText, Filter, Fuel, Search } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

export default function StationLposQueueView() {
  const { lpos, triggerPumpAction, setPreviewDoc, setStationTab, brand, showToast, pumps } =
    useFuelGuard();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [selectedPump, setSelectedPump] = useState('PUMP-01');

  const filteredLpos = useMemo(() => lpos.filter((lpo) => {
    const search = query.trim().toLowerCase();
    const matchesQuery = !search || [
      lpo.id, lpo.truckPlate, lpo.driver, lpo.clientName, lpo.route,
    ].some((value) => String(value || '').toLowerCase().includes(search));
    const matchesStatus = statusFilter === 'All' || lpo.status === statusFilter;
    const matchesGrade = gradeFilter === 'All' || lpo.grade.toLowerCase().includes(gradeFilter.toLowerCase());
    return matchesQuery && matchesStatus && matchesGrade;
  }), [lpos, query, statusFilter, gradeFilter]);

  const dispatch = (lpo) => {
    triggerPumpAction(selectedPump, 'authorize', {
      truckPlate: lpo.truckPlate,
      lpoRef: `${lpo.id} • Verified`,
      targetLiters: lpo.authorizedLiters,
    });
    showToast(`Authorized ${lpo.id} (${lpo.truckPlate} • ${lpo.authorizedLiters} L) on ${selectedPump}.`);
    setStationTab('live-forecourt');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white">Incoming Electronic LPOs</h1>
          <p className="text-xs text-slate-400">Search and review fuel requests before assigning an authorized request to a simulated pump.</p>
        </div>
        <label className="text-xs text-slate-400">
          Target pump
          <select value={selectedPump} onChange={(event) => setSelectedPump(event.target.value)} className="ml-2 rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white">
            {pumps.map((pump) => <option key={pump.id} value={pump.id}>{pump.label}</option>)}
          </select>
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4"><p className="text-xs text-slate-400">All requests</p><p className="mt-1 text-2xl font-bold text-white">{lpos.length}</p></div>
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4"><p className="text-xs text-slate-400">Ready to dispatch</p><p className="mt-1 text-2xl font-bold text-amber-300">{lpos.filter((item) => item.status !== 'Dispensed & Invoiced').length}</p></div>
        <div className="rounded-xl border border-slate-800 bg-[#0d1626] p-4"><p className="text-xs text-slate-400">Requested volume</p><p className="mt-1 text-2xl font-bold text-sky-300">{lpos.reduce((sum, item) => sum + Number(item.authorizedLiters || 0), 0).toLocaleString()} L</p></div>
      </div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-[#0d1626] p-4">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search LPO, plate, driver, client, route" className="w-full rounded-lg border border-slate-700 bg-[#08101c] py-2 pl-9 pr-3 text-xs text-white" />
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-400"><Filter className="h-4 w-4" />
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-slate-700 bg-[#08101c] px-2.5 py-2 text-white">
            <option value="All">All statuses</option><option value="Approved & Ready for Dispatch">Ready for dispatch</option><option value="Dispensed & Invoiced">Dispensed</option>
          </select>
        </label>
        <select value={gradeFilter} onChange={(event) => setGradeFilter(event.target.value)} className="rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-xs text-white">
          <option value="All">All fuel grades</option><option value="Diesel">Diesel</option><option value="Petrol">Petrol</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0d1626]">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="bg-[#08101c] text-slate-400"><tr>
            <th className="px-4 py-3">LPO</th><th className="px-4 py-3">Client</th><th className="px-4 py-3">Vehicle / driver</th><th className="px-4 py-3">Fuel request</th><th className="px-4 py-3">Value</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-800 text-slate-300">
            {filteredLpos.map((lpo) => {
              const isDispensed = lpo.status === 'Dispensed & Invoiced';
              return (
                <tr key={lpo.id}>
                  <td className="px-4 py-3"><strong className="font-mono text-sky-300">{lpo.id}</strong><div className="text-[10px] text-slate-500">{lpo.createdAt}</div></td>
                  <td className="px-4 py-3">{lpo.clientName}<div className="text-[10px] text-slate-500">{lpo.kraPin}</div></td>
                  <td className="px-4 py-3">{lpo.truckPlate}<div className="text-[10px] text-slate-500">{lpo.driver}</div></td>
                  <td className="px-4 py-3">{lpo.authorizedLiters} L · {lpo.grade}</td>
                  <td className="px-4 py-3">KES {Number(lpo.totalValue || 0).toLocaleString()}</td>
                  <td className="px-4 py-3"><span className={`inline-flex items-center gap-1 ${isDispensed ? 'text-emerald-300' : 'text-amber-300'}`}>{isDispensed ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}{lpo.status}</span></td>
                  <td className="px-4 py-3 text-right">
                    {!isDispensed && <button onClick={() => dispatch(lpo)} style={{ backgroundColor: brand.primaryColor }} className="mr-2 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-white"><Fuel className="h-3 w-3" /> Authorize pump</button>}
                    <button onClick={() => setPreviewDoc({ type: 'elpo', docNumber: lpo.id, clientName: lpo.clientName, truckPlate: lpo.truckPlate, driver: lpo.driver, grade: lpo.grade, liters: lpo.authorizedLiters, rate: lpo.rate, amount: lpo.totalValue, date: lpo.createdAt })} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-[11px]"><Download className="h-3 w-3" /> e-LPO PDF</button>
                  </td>
                </tr>
              );
            })}
            {!filteredLpos.length && <tr><td colSpan={7} className="p-8 text-center text-slate-400"><FileText className="mx-auto mb-2 h-5 w-5" />No requests match the current filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
