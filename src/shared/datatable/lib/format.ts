import { formatDate, formatDateTime } from '@/lib/date';

const DASH = '—';

function valid(value: string | Date | null | undefined): value is string | Date {
  if (!value) return false;
  return !Number.isNaN(new Date(value).getTime());
}

/** "12 Nov 2026, 14:05", or a dash for a missing or invalid value. */
export function tableDateTime(value: string | Date | null | undefined): string {
  return valid(value) ? formatDateTime(value) : DASH;
}

/** "12 Nov 2026", or a dash for a missing or invalid value. */
export function tableDate(value: string | Date | null | undefined): string {
  return valid(value) ? formatDate(value) : DASH;
}
