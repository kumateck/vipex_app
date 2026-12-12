import type { DateRange } from 'react-day-picker';

const pad = (value: number) => String(value).padStart(2, '0');

/** Calendar day as `YYYY-MM-DD` (the picker's local day; Ghana time is UTC). */
export function toDayParam(date: Date | undefined): string | undefined {
  if (!date) return undefined;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Query params for a received-date range; one picked day means that day only. */
export function receivedRangeParams(range: DateRange | undefined) {
  const receivedFrom = toDayParam(range?.from);
  const receivedTo = toDayParam(range?.to ?? range?.from);
  return { receivedFrom, receivedTo };
}

/** "Received 01/12/2026 – 10/12/2026" for the printed queue; empty without a range. */
export function receivedRangeLabel(range: DateRange | undefined): string {
  const { receivedFrom, receivedTo } = receivedRangeParams(range);
  if (!receivedFrom) return '';
  const day = (value: string) => value.split('-').reverse().join('/');
  return receivedFrom === receivedTo
    ? `Received ${day(receivedFrom)}`
    : `Received ${day(receivedFrom)} – ${day(receivedTo ?? receivedFrom)}`;
}
