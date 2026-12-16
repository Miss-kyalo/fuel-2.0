import React, { useMemo, useState } from 'react';
import { CheckCheck, FileUp, Landmark, Receipt, Tag } from 'lucide-react';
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

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeRef(value) {
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function normalizeDateKey(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return raw.toLowerCase().replace(/\s+/g, '');
}

function matchAgainstReceiptsAndClients(row, receipts, knownClients) {
  const rowRef = normalizeRef(row.bankRef);
  const rowDate = normalizeDateKey(row.date);
  const rowAmt = Number(row.amount || 0);
  const rowDesc = normalizeText(row.depositorName);

  let bestReceipt = null;
  let bestScore = 0;

  for (const rcpt of receipts || []) {
    const rcptRef = normalizeRef(rcpt.bankRef);
    const rcptDate = normalizeDateKey(rcpt.date);
    const rcptAmt = Number(rcpt.amount || 0);

    const refMatch = Boolean(rowRef && rcptRef && (rowRef === rcptRef || rowRef.includes(rcptRef) || rcptRef.includes(rowRef)));
    const dateMatch = Boolean(rowDate && rcptDate && rowDate === rcptDate);
    const amtMatch = Math.abs(rowAmt - rcptAmt) <= 1;

    const score = (refMatch ? 50 : 0) + (dateMatch ? 25 : 0) + (amtMatch ? 25 : 0);
    if (score >= 50 && score > bestScore) {
      bestScore = score;
      const parts = [];
      if (dateMatch) parts.push('Date');
      if (refMatch) parts.push('Bank Ref');
      if (amtMatch) parts.push('Amount');
      bestReceipt = {
        clientName: rcpt.clientName,
        basis: `Receipt match: ${parts.join(' + ')}`,
        confidence: Math.min(99, score),
      };
    }
  }

  if (bestReceipt) {
    return {
      proposedClient: bestReceipt.clientName,
      confidence: bestReceipt.confidence,
      rule: bestReceipt.basis,
      status: 'Auto-Matched',
    };
  }

  for (const client of knownClients) {
    const normClient = normalizeText(client);
    if (normClient && rowDesc.includes(normClient)) {
      return {
        proposedClient: client,
        confidence: 80,
        rule: 'Client name in statement',
        status: 'Auto-Matched',
      };
    }
  }

  return {
    proposedClient: '',
    confidence: 30,
    rule: 'No receipt/client match yet',
    status: 'Unreconciled — Awaiting Client Match',
  };
}

function parseStatement(text, fileName, receipts, knownClients) {
  if (/\.pdf$/i.test(fileName)) {
    throw new Error('PDF extraction requires an OCR service. Upload CSV or MT940 text.');
  }
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) {
    throw new Error('The CSV must include a header and at least one transaction.');
  }
  const headers = splitCsvRow(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const findColumn = (...names) => headers.findIndex((h) => names.includes(h));
  const dateIndex = findColumn('date', 'txndate', 'transactiondate');
  const refIndex = findColumn('reference', 'bankref', 'ref', 'transactionid');
  const nameIndex = findColumn('depositor', 'depositorname', 'name', 'description', 'details');
  const amountIndex = findColumn('amount', 'credit', 'deposit');

  if (amountIndex < 0) {
    throw new Error('CSV needs an amount/credit column.');
  }

  return lines
    .slice(1)
    .map((line, index) => {
      const columns = splitCsvRow(line);
      const date = dateIndex < 0 ? '' : columns[dateIndex];
      const bankRef = refIndex < 0 ? `CSV-${index + 1}` : columns[refIndex];
      const depositorName = nameIndex < 0 ? '' : columns[nameIndex];
      const amount = Number(String(columns[amountIndex] || '').replace(/[,\s]/g, ''));
      const matched = matchAgainstReceiptsAndClients(
        { date, bankRef, depositorName, amount },
        receipts,
        knownClients
      );
      return {
        id: `IMP-${Date.now()}-${index}`,
        date,
        bankRef,
        depositorName: depositorName || bankRef,
        amount,
        ...matched,
      };
    })
    .filter((item) => Number.isFinite(item.amount) && item.amount > 0);
}

export default function BankReconciliationView() {
  const {
    bankMatches,
    importBankStatement,
    confirmBankMatches,
    paymentReceipts,
    submitPaymentReceipt,
    showToast,
    brand,
    lpos,
    fuelEntries,
  } = useFuelGuard();

  const [receiptClient, setReceiptClient] = useState(brand?.clientName || 'Apex Logistics Ltd');
  const [receiptDate, setReceiptDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [receiptRef, setReceiptRef] = useState('');
  const [receiptAmount, setReceiptAmount] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');

  const [acknowledgedIds, setAcknowledgedIds] = useState({});
  const [rowClientChoice, setRowClientChoice] = useState({});
  const [isImporting, setIsImporting] = useState(false);

  const knownClients = useMemo(() => {
    const names = new Set([
      brand?.clientName,
      ...(paymentReceipts || []).map((r) => r.clientName),
      ...lpos.map((l) => l.clientName),
      ...fuelEntries.map((f) => f.clientName),
      ...bankMatches.map((b) => b.proposedClient),
    ]);
    return [...names].filter(Boolean);
  }, [brand?.clientName, paymentReceipts, lpos, fuelEntries, bankMatches]);

  const rows = useMemo(
    () =>
      bankMatches.map((item) => {
        const auto = matchAgainstReceiptsAndClients(item, paymentReceipts, knownClients);
        const clientName =
          rowClientChoice[item.id] ?? item.proposedClient ?? auto.proposedClient ?? '';
        const isAck = Boolean(acknowledgedIds[item.id]) || item.status === 'Confirmed & Posted';
        return {
          ...item,
          clientName,
          matchBasis: item.rule || auto.rule,
          confidence: item.confidence ?? auto.confidence,
          isAck,
          status: isAck
            ? 'Acknowledged'
            : clientName === 'Other Expense'
            ? 'Other Expense'
            : clientName
            ? 'Auto-Matched'
            : 'Unreconciled — Awaiting Client Match',
        };
      }),
    [bankMatches, paymentReceipts, knownClients, rowClientChoice, acknowledgedIds]
  );

  const handleReceiptUpload = (e) => {
    e.preventDefault();
    const amt = Number(receiptAmount);
    if (!receiptRef.trim() || !Number.isFinite(amt) || amt <= 0) {
      showToast('Enter a valid bank reference and positive payment amount.');
      return;
    }
    submitPaymentReceipt({
      clientName: receiptClient.trim() || brand?.clientName,
      date: receiptDate,
      bankRef: receiptRef.trim(),
      amount: amt,
      fileName: receiptFileName,
    });
    setReceiptRef('');
    setReceiptAmount('');
    setReceiptFileName('');
  };

  const handleStatementFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setIsImporting(true);
    try {
      const parsed = parseStatement(await file.text(), file.name, paymentReceipts, knownClients);
      if (!parsed.length) {
        throw new Error('No positive deposit transactions found in statement.');
      }
      await importBankStatement(parsed);
    } catch (error) {
      showToast(error.message || 'Unable to parse statement.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleAcknowledge = async (row) => {
    const chosen = rowClientChoice[row.id] ?? row.clientName;
    if (chosen && chosen !== 'Other Expense' && row.status !== 'Confirmed & Posted') {
      await confirmBankMatches([row.id], chosen);
    }
    setAcknowledgedIds((prev) => ({ ...prev, [row.id]: true }));
    showToast(`Marked ${row.bankRef || row.id} as Acknowledged.`);
  };

  const handleMarkOtherExpense = (row) => {
    setRowClientChoice((prev) => ({ ...prev, [row.id]: 'Other Expense' }));
    setAcknowledgedIds((prev) => ({ ...prev, [row.id]: true }));
    showToast(`Marked ${row.bankRef || row.id} as Other Expense & Acknowledged.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white">Bank & Receipt Reconciliation</h1>
          <p className="text-xs text-slate-400">
            Client receipts match statement rows by date, bank reference, and amount; review the
            list and mark Acknowledged.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white">
          <FileUp className="h-4 w-4" />
          {isImporting ? 'Reading statement…' : 'Upload Bank Statement (CSV / MT940)'}
          <input
            type="file"
            accept=".csv,.txt,.mt940,.pdf"
            onChange={handleStatementFile}
            disabled={isImporting}
            className="sr-only"
          />
        </label>
      </div>

      <form
        onSubmit={handleReceiptUpload}
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-[#0d1626] p-4 sm:grid-cols-5"
      >
        <label className="text-xs text-slate-300">
          Client Name
          <input
            list="recon-clients-list"
            value={receiptClient}
            onChange={(e) => setReceiptClient(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          />
          <datalist id="recon-clients-list">
            {knownClients.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>

        <label className="text-xs text-slate-300">
          Payment Date
          <input
            type="date"
            value={receiptDate}
            onChange={(e) => setReceiptDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          />
        </label>

        <label className="text-xs text-slate-300">
          Bank Reference
          <input
            required
            value={receiptRef}
            onChange={(e) => setReceiptRef(e.target.value)}
            placeholder="e.g. FT2635098123"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          />
        </label>

        <label className="text-xs text-slate-300">
          Amount (KES)
          <input
            type="number"
            min="1"
            step="any"
            required
            value={receiptAmount}
            onChange={(e) => setReceiptAmount(e.target.value)}
            placeholder="e.g. 250000"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-[#08101c] px-3 py-2 text-white"
          />
        </label>

        <div className="flex flex-col justify-end gap-1.5">
          <label className="cursor-pointer rounded-lg border border-dashed border-slate-700 bg-[#08101c] px-3 py-1.5 text-center text-[11px] text-slate-400 hover:text-white">
            <Receipt className="mr-1 inline h-3.5 w-3.5" />
            {receiptFileName || 'Attach receipt file'}
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.pdf"
              onChange={(e) => setReceiptFileName(e.target.files?.[0]?.name || '')}
              className="sr-only"
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            Upload Receipt
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0d1626]">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Landmark className="h-4 w-4 text-sky-400" /> Matched & Statement Items ({rows.length})
          </span>
          <span>{(paymentReceipts || []).length} client receipt(s) on file</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="bg-[#08101c] text-slate-400">
              <tr>
                <th className="px-4 py-3">Date / Bank Ref</th>
                <th className="px-4 py-3">Statement Detail</th>
                <th className="px-4 py-3">Client / Account</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Match Basis</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3">
                    <div>{row.date || '—'}</div>
                    <div className="font-mono text-slate-400">{row.bankRef || '—'}</div>
                  </td>
                  <td className="px-4 py-3">{row.depositorName || '—'}</td>
                  <td className="px-4 py-3">
                    <input
                      list="recon-clients-list"
                      value={rowClientChoice[row.id] ?? row.clientName}
                      onChange={(e) =>
                        setRowClientChoice((prev) => ({ ...prev, [row.id]: e.target.value }))
                      }
                      placeholder="Select client or Other Expense"
                      className="w-48 rounded-lg border border-slate-700 bg-[#08101c] px-2.5 py-1.5 text-white"
                    />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-white">
                    KES {Number(row.amount || 0).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-[11px] text-slate-400">{row.matchBasis}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        row.isAck
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : row.clientName
                          ? 'bg-sky-500/15 text-sky-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAcknowledge(row)}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                          row.isAck
                            ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'bg-emerald-600 text-white hover:bg-emerald-500'
                        }`}
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        {row.isAck ? 'Acknowledged' : 'Acknowledged'}
                      </button>
                      {!row.isAck && (
                        <button
                          type="button"
                          onClick={() => handleMarkOtherExpense(row)}
                          title="Mark as Other Expense"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-slate-700"
                        >
                          <Tag className="h-3 w-3 text-amber-400" />
                          Expense
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
