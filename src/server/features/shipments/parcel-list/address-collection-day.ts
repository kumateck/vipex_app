import { BadRequest } from '@/server/utils/http-error';

export type AddressCollectionFilter = { day?: { start: Date; end: Date } };

export function addressCollectionDayBounds(value: string) {
  const start = new Date(`${value}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith('0000') ||
    Number.isNaN(start.getTime()) ||
    start.toISOString().slice(0, 10) !== value
  ) {
    throw BadRequest('Collection date must be a valid calendar date in YYYY-MM-DD format');
  }
  // Accra observes UTC, and delivery timestamps are stored in UTC.
  return { start, end: new Date(start.getTime() + 86_400_000) };
}
