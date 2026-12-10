import { formatDateTime as sharedFormatDateTime } from '@/lib/dates';
import type { ReportOption } from '../types/reports-center.types';

export function todayDateInputValue() {
  return new Date().toISOString().slice(0, 10);
}

export function parseDateInputValue(value: string) {
  if (!value) return undefined;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function toDateInputValue(date?: Date) {
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatMoneyPsw(amountPsw?: number | null, currencyCode = 'GHS') {
  return new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amountPsw ?? 0) / 100);
}

export function formatDate(value?: string | null) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString();
}

export function formatDateTime(value?: string | null) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return sharedFormatDateTime(value);
}

export function formatMinutes(minutes?: number | null) {
  const total = Number(minutes ?? 0);
  if (!total) return '-';
  const hours = Math.floor(total / 60);
  const remainder = total % 60;
  return `${hours}h ${remainder}m`;
}

export function toDateTimeRange(from: string, to: string) {
  return {
    dateFrom: `${from}T00:00:00.000`,
    dateTo: `${to}T23:59:59.999`,
  };
}

/** Name of the selected option, or the "all" label when nothing (or an unknown ID) is selected. */
export function optionName(options: readonly ReportOption[], id: string | null, fallback: string) {
  return options.find((item) => item.id === id)?.name ?? fallback;
}

/** Label of a selected status, or the "all" label when none is selected. */
export function statusName<TKey extends string | number>(
  labels: Record<TKey, string>,
  value: TKey | null,
  fallback: string,
) {
  return value !== null ? (labels[value] ?? String(value)) : fallback;
}

export const count = (value?: number | null) => String(value ?? 0);
export const orDash = (value?: string | null) => value ?? '-';
