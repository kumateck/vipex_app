import type { ReportColumnGroup, ReportSection } from '../types/reports-center.types';
import { formatDate, formatMoneyPsw } from '../utils/report-format';

export type CatalogColumn<TRow> = readonly [header: string, value: (row: TRow) => string];

/** A report section from rows and `[header, value]` columns. */
export function section<TRow>(
  heading: string,
  rows: readonly TRow[],
  columns: ReadonlyArray<CatalogColumn<TRow>>,
  groups?: readonly ReportColumnGroup[],
): ReportSection {
  return {
    heading,
    headers: columns.map(([header]) => header),
    rows: rows.map((row) => columns.map(([, value]) => value(row))),
    ...(groups ? { groups } : {}),
  };
}

/** Rows grouped by a label, in label order; empty labels group under "-". */
export function groupRows<TRow>(rows: readonly TRow[], label: (row: TRow) => string | null) {
  const groups = new Map<string, TRow[]>();
  for (const row of rows) {
    const key = label(row) || '-';
    const list = groups.get(key);
    if (list) list.push(row);
    else groups.set(key, [row]);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export const text = (value: unknown) =>
  value === null || value === undefined || value === '' ? '-' : String(value);
export const num = (value: unknown) => Number(value ?? 0) || 0;
export const whole = (value: unknown) => num(value).toLocaleString();
export const money = (value: unknown) => formatMoneyPsw(num(value));
export const date = (value: unknown) => formatDate(typeof value === 'string' ? value : null);
export const yesNo = (value: unknown) => (value ? 'Yes' : 'No');
export const label = (labels: Record<number, string>, value: unknown) =>
  labels[num(value)] ?? text(value);
export const sum = <TRow>(rows: readonly TRow[], value: (row: TRow) => unknown) =>
  rows.reduce((total, row) => total + num(value(row)), 0);
export const countWhere = <TRow>(rows: readonly TRow[], test: (row: TRow) => boolean) =>
  rows.reduce((total, row) => total + (test(row) ? 1 : 0), 0);
