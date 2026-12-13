import { evidenceLabel, reportText } from '@/shared/reporting';
import type { AuditGroup } from './audit-evidence-groups';
import { formatDateTime } from '@/lib/dates';
import type { AuditEvidenceCell, AuditEvidenceRow } from '../types/audit-evidence.types';

const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const ACRONYMS: Record<string, string> = { mtn: 'MTN', ghs: 'GHS', otp: 'OTP' };

/** Amount fields end in "Psw" (pesewas) in every audit API. */
export const isAmountKey = (key: string) => key.endsWith('Psw');

/** "openingDebitPsw" → "Opening debit (GHS)". */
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
  return reportText(value);
}

export function auditCellLines(report: string, group: AuditGroup, row: AuditEvidenceRow) {
  const lines: string[] = [];
  for (const [key, label] of Object.entries(group.fields)) {
    const raw = row[key];
    if (raw == null || raw === '') continue;
    const value = typeof raw === 'boolean' ? raw : evidenceLabel(report, key, raw);
    const text = formatAuditCell(key, value);
    lines.push(label ? `${label}: ${text}` : text);
  }
  return lines;
}

/** Headline totals from the API (record counts and amount sums) as label and value pairs. */
export function auditTotals(totals: Record<string, AuditEvidenceCell> | undefined) {
  return Object.entries(totals ?? {}).map(([key, value]) => ({
    label: key === 'totalRecords' ? 'Records' : auditColumnLabel(key),
    value:
      typeof value === 'number' && !isAmountKey(key)
        ? value.toLocaleString('en-GH')
        : formatAuditCell(key, value),
  }));
}
