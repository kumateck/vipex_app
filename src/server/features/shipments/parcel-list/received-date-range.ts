import { sql, type SQL } from 'drizzle-orm';
import { BadRequest } from '../../../utils/http-error';
import { effectiveParcelReceivedAt } from '../parcel-repositories/parcel-repository.types';

const DAY_MS = 86_400_000;

function dayStart(value: string, label: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw BadRequest(`${label} must be YYYY-MM-DD`);
  const start = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || start.toISOString().slice(0, 10) !== value) {
    throw BadRequest(`${label} is not a valid calendar date`);
  }
  return start;
}

/**
 * Bounds for "received at the branch between these days" (Ghana time is UTC): from the start
 * of `from` up to the end of `to`. Either side may be left open.
 */
export function receivedDateBounds(from?: string | null, to?: string | null) {
  const start = from ? dayStart(from, 'Received from') : undefined;
  const end = to ? new Date(dayStart(to, 'Received to').getTime() + DAY_MS) : undefined;
  if (start && end && start >= end) {
    throw BadRequest('Received from must be on or before Received to');
  }
  return { start, end };
}

/**
 * Conditions on the parcel's received date (`received_at`, or the first receive audit for
 * parcels received before that column existed). Parcels never received do not match.
 */
export function receivedDateConditions(from?: string | null, to?: string | null): SQL[] {
  const { start, end } = receivedDateBounds(from, to);
  const receivedAt = effectiveParcelReceivedAt();
  const conditions: SQL[] = [];
  if (start) conditions.push(sql`${receivedAt} >= ${start.toISOString()}::timestamptz`);
  if (end) conditions.push(sql`${receivedAt} < ${end.toISOString()}::timestamptz`);
  return conditions;
}
