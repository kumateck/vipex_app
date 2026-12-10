import { formatDateTime } from '@/lib/dates';
import type { AuditEvidenceCell, AuditEvidenceRow } from '../types/audit-evidence.types';

const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const ACRONYMS: Record<string, string> = { id: 'ID', mtn: 'MTN', ghs: 'GHS', otp: 'OTP' };

/** Amount fields end in "Psw" (pesewas) in every audit API. */
export const isAmountKey = (key: string) => key.endsWith('Psw');

/** "openingDebitPsw" → "Opening debit (GHS)", "cashierUserId" → "Cashier user ID". */
export function auditColumnLabel(key: string) {
  const base = isAmountKey(key) ? key.slice(0, -3) : key;
  const words = base
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(' ')
    .map((word) => ACRONYMS[word.toLowerCase()] ?? word.toLowerCase());
  const label = words.join(' ');
  const sentence = label.charAt(0).toUpperCase() + label.slice(1);
  return isAmountKey(key) ? `${sentence} (GHS)` : sentence;
}

const money = new Intl.NumberFormat('en-GH', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** One cell as shown on screen and in print: amounts in cedis, dates local, Yes/No, "-" for empty. */
export function formatAuditCell(key: string, value: AuditEvidenceCell): string {
  if (value === null || value === undefined || value === '') return '-';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number')
    return isAmountKey(key) ? money.format(value / 100) : String(value);
  if (ISO_DATE_TIME.test(value)) return formatDateTime(value);
  return value;
}

/** Column keys in the API's order, taken from the rows (an empty page has no columns). */
export function auditColumnKeys(rows: readonly AuditEvidenceRow[]) {
  const keys: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key);
        keys.push(key);
      }
    }
  }
  return keys;
}

/** Headline totals from the API (record counts and amount sums) as label and value pairs. */
export function auditTotals(totals: Record<string, AuditEvidenceCell> | undefined) {
  return Object.entries(totals ?? {}).map(([key, value]) => ({
    label: key === 'totalRecords' ? 'Records' : auditColumnLabel(key),
    value: formatAuditCell(key, value),
  }));
}

/** The loaded rows as a printable section (headings and formatted text). */
export function auditSection(heading: string, rows: readonly AuditEvidenceRow[]) {
  const keys = auditColumnKeys(rows);
  return {
    heading,
    headers: keys.map(auditColumnLabel),
    rows: rows.map((row) => keys.map((key) => formatAuditCell(key, row[key] ?? null))),
  };
}
