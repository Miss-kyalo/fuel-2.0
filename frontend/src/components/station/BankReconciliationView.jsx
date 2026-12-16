import React, { useMemo, useState } from 'react';
import { Check, FileUp, Landmark } from 'lucide-react';
import { useFuelGuard } from '../../context/FuelGuardContext';

function splitCsvRow(line) {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"' && quoted) {
      cell += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === ',' && !quoted) {
      cells.push(cell.trim());
      cell = '';
    } else {
      cell += character;
    }
  }
  cells.push(cell.trim());
  return cells;
}

function parseStatement(text, fileName) {
  if (/\.pdf$/i.test(fileName)) {
    throw new Error('PDF extraction requires an OCR service. Upload CSV or MT940 text for this demo.');
  }
  if (/\.mt940$/i.test(fileName)) {
    const transactions = [];
    let current = null;
    for (const line of text.split(/\r?\n/)) {
      if (line.startsWith(':61:')) {
        if (current) transactions.push(current);
        const match = line.match(/^:61:(\d{6}).*?([CD])([\d,]+)(?:N[A-Z0-9]+)?(.*)$/);
        current = match
          ? {
              date: match[1],
              amount: Number(match[3].replace(',', '.')),
              bankRef: match[5].trim() || 'MT940',
              depositorName: '',
            }
          : null;
      } else if (current && line.startsWith(':86:')) {
        current.depositorName = line.slice(4).trim();
      }
    }
    if (current) transactions.push(current);
    return transactions.filter((item) => item.amount > 0);
  }
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) throw new Error('The CSV must include a header and at least one transaction.');
  const headers = splitCsvRow(lines[0]).map((header) => header.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const findColumn = (...names) => headers.findIndex((header) => names.includes(header));
  const dateIndex = findColumn('date', 'txndate', 'transactiondate');
  const refIndex = findColumn('reference', 'bankref', 'ref', 'transactionid');
  const nameIndex = findColumn('depositor', 'depositorname', 'name', 'description', 'details');
  const amountIndex = findColumn('amount', 'credit', 'deposit');
  if (nameIndex < 0 || amountIndex < 0) {
    throw new Error('CSV needs depositor/name and amount/credit columns.');
  }
  return lines.slice(1).map((line, index) => {
    const columns = splitCsvRow(line);
    return {
      date: dateIndex < 0 ? '' : columns[dateIndex],
      bankRef: refIndex < 0 ? `CSV-${index + 1}` : columns[refIndex],
      depositorName: columns[nameIndex],
      amount: Number(String(columns[amountIndex] || '').replace(/[,\s]/g, '')),
    };
  }).filter((item) => item.depositorName && Number.isFinite(item.amount) && item.amount > 0);
}

export default function BankReconciliationView() {
  const { bankMatches, importBankStatement, confirmBankMatches, showToast, brand } = useFuelGuard();
  const [selectedIds, setSelectedIds] = useState([]);
  const [assignedClient, setAssignedClient] = useState(brand.clientName);
  const [isImporting, setIsImporting] = useState(false);
  const pending = useMemo(() => bankMatches.filter((item) => item.status !== 'Confirmed & Posted'), [bankMatches]);

  const importFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setIsImporting(true);
    try {
      const transactions = parseStatement(await file.text(), file.name);
      if (!transactions.length) throw new Error('No positive deposit transactions could be read from this statement.');
      await importBankStatement(transactions);
    } catch (error) {
      showToast(error.message || 'Unable to parse the uploaded statement.');
    } finally {
      setIsImporting(false);
    }
  };

  const confirmSelected = async () => {
    if (!selectedIds.length || !assignedClient) {
      showToast('Select at least one transaction and choose a client.');
      return;
    }
    await confirmBankMatches(selectedIds, assignedClient);
    setSelectedIds([]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white">Bank Statement Reconciliation</h1>
          <p className="text-xs text-slate-400">Match suggestions require human approval before they affect client balances.</p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white">
          <FileUp className="h-4 w-4" /> {isImporting ? 'Reading statement…' : 'Upload CSV / MT940'}
          <input type="file" accept=".csv,.txt,.mt940,.pdf" onChange={importFile} disabled={isImporting} className="sr-only" />
        </label>
      </div>
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
        Prototype matching uses depositor-name heuristics, not an AI model. PDF files require OCR and are not processed here. Confirming a match posts a demo payment.
      </div>
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-800 bg-[#0d1626] p-4">
        <label className="min-w-52 text-xs text-slate-300">
          Post selected deposits to
          <input value={assignedClient} onChange={(event) => setAssignedClient(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white" />
        </label>
        <button onClick={confirmSelected} disabled={!selectedIds.length} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40">
          <Check className="h-4 w-4" /> Confirm selected ({selectedIds.length})
        </button>
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-400"><Landmark className="h-4 w-4" /> {pending.length} awaiting review</span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#0d1626]">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="bg-[#08101c] text-slate-400"><tr>
            <th className="px-4 py-3">Review</th><th className="px-4 py-3">Date / Bank ref</th><th className="px-4 py-3">Depositor</th><th className="px-4 py-3">Suggested client</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Confidence</th><th className="px-4 py-3">Receipt / Status</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-800 text-slate-300">
            {bankMatches.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3"><input type="checkbox" disabled={item.status === 'Confirmed & Posted'} checked={selectedIds.includes(item.id)} onChange={(event) => setSelectedIds((ids) => event.target.checked ? [...ids, item.id] : ids.filter((id) => id !== item.id))} /></td>
                <td className="px-4 py-3"><div>{item.date}</div><div className="font-mono text-slate-400">{item.bankRef}</div></td>
                <td className="px-4 py-3">{item.depositorName}</td>
                <td className="px-4 py-3">{item.proposedClient || 'Assign manually'}</td>
                <td className="px-4 py-3 font-semibold text-white">KES {Number(item.amount).toLocaleString()}</td>
                <td className="px-4 py-3"><span className={item.confidence < 50 ? 'text-amber-300' : 'text-emerald-300'}>{item.confidence}%</span><div className="text-[10px] text-slate-500">{item.rule}</div></td>
                <td className="px-4 py-3">{item.receiptStatus}<div className="text-[10px] text-slate-500">{item.status}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
