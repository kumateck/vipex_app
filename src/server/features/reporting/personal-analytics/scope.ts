import type { PersonalAnalyticsQuery } from '@/shared/reporting';
import { BadRequest, Forbidden } from '@/server/utils/http-error';

const DAY = 86_400_000;
const MAX_DAYS = 366;

export type PersonalAnalyticsScope = {
  companyId: string;
  userId: string;
  from: string;
  to: string;
  /** Start of `from` (UTC). */
  start: Date;
  /** Start of the day after `to` (UTC), exclusive. */
  until: Date;
};

function parseDay(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  )
    throw BadRequest('Invalid analytics date');
  return date;
}

/**
 * Personal analytics are always about the signed-in user in their own company: the request
 * carries no user or company id, so nobody can read another person's figures.
 */
export function resolvePersonalAnalyticsScope(
  user: { sub?: string | null; companyId?: string | null },
  query: PersonalAnalyticsQuery,
): PersonalAnalyticsScope {
  if (!user.sub || !user.companyId) throw Forbidden('Authenticated user context is missing');
  const start = parseDay(query.from);
  const end = parseDay(query.to);
  if (end < start || (end.getTime() - start.getTime()) / DAY >= MAX_DAYS)
    throw BadRequest('Choose a date range of 1 to 366 days');
  return {
    companyId: user.companyId,
    userId: user.sub,
    from: query.from,
    to: query.to,
    start,
    until: new Date(end.getTime() + DAY),
  };
}
