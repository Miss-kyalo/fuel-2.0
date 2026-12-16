// src/utils/exportData.js
const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

function sanitizeSpreadsheetCell(value) {
  const text = value == null ? '' : String(value);
  return FORMULA_PREFIX_RE.test(text) ? `'${text}` : text;
}

function csvCell(value) {
  const safeText = sanitizeSpreadsheetCell(value);
  return `"${safeText.replaceAll('"', '""')}"`;
}

function sanitizeFilename(filename) {
  const cleaned = String(filename || 'fuelguard-export')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'fuelguard-export';
}

export function downloadRecords(records, filename, format = 'csv') {
  const safeRecords = (Array.isArray(records) ? records : []).filter(
    (record) => record && typeof record === 'object' && !Array.isArray(record)
  );
  const normalizedFormat = ['csv', 'json', 'txt'].includes(String(format).toLowerCase())
    ? String(format).toLowerCase()
    : 'csv';

  let contents;
  let mimeType;

  if (normalizedFormat === 'json') {
    contents = JSON.stringify(safeRecords, null, 2);
    mimeType = 'application/json;charset=utf-8';
  } else if (normalizedFormat === 'txt') {
    contents = safeRecords
      .map((record) =>
        Object.entries(record)
          .map(([key, value]) => `${key}: ${value ?? ''}`)
          .join('\n')
      )
      .join('\n\n');
    mimeType = 'text/plain;charset=utf-8';
  } else {
    const headers = [...new Set(safeRecords.flatMap((record) => Object.keys(record)))];
    contents = `\uFEFF${[
      headers.map(csvCell).join(','),
      ...safeRecords.map((record) =>
        headers.map((header) => csvCell(record[header])).join(',')
      ),
    ].join('\r\n')}`;
    mimeType = 'text/csv;charset=utf-8';
  }

  const url = URL.createObjectURL(new Blob([contents], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFilename(filename)}.${normalizedFormat}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadDocumentReceipt(documentData = {}, brand = {}) {
  const doc = documentData && typeof documentData === 'object' ? documentData : {};
  const br = brand && typeof brand === 'object' ? brand : {};
  const amount = Number(doc.amount || 0);
  const liters = Number(doc.liters || 0);

  const rows = [
    `FuelGuard • ${br.stationName || 'FuelGuard Station'}`,
    `Station PIN: ${br.stationPin || '—'}`,
    `Document type: ${doc.type || 'document'}`,
    `Document number: ${doc.docNumber || '—'}`,
    `Client: ${doc.clientName || br.clientName || '—'}`,
    `Vehicle: ${doc.truckPlate || '—'}`,
    `Volume: ${Number.isFinite(liters) ? liters : 0} L`,
    `Amount: KES ${(Number.isFinite(amount) ? amount : 0).toLocaleString()}`,
    `Date: ${doc.date || new Date().toLocaleDateString('en-GB')}`,
    'Prototype receipt only. This is not a KRA-issued tax invoice.',
  ];

  downloadRecords(
    [Object.fromEntries(rows.map((row, index) => [`line${index + 1}`, row]))],
    doc.docNumber || 'fuelguard-receipt',
    'txt'
  );
}