import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { env } from '@/server/utils/env';
import { logger } from '@/server/utils/logger';
import {
  bookingPrefixCapacityQuery,
  bookingPrefixCapacityWarning,
  bookingReferenceCapacityQuery,
  bookingReferenceCapacityWarning,
} from './capacity-query';

const CHECK_INTERVAL_MS = 60 * 60 * 1000;

async function checkCapacity() {
  const [tables] = await db.execute<{ available: boolean }>(sql`
    select to_regclass('booking_references') is not null
      and to_regclass('booking_location_prefixes') is not null as available
  `);
  if (!tables?.available) return;

  const [references, prefixes] = await Promise.all([
    db.execute<{ prefix: string; month_code: string; issued: number; remaining: number }>(sql`
      select * from (${sql.raw(bookingReferenceCapacityQuery)}) as capacity
      where remaining <= ${bookingReferenceCapacityWarning}
    `),
    db.execute<{ branch_code: string; assigned: number; remaining: number }>(sql`
      select * from (${sql.raw(bookingPrefixCapacityQuery)}) as capacity
      where remaining <= ${bookingPrefixCapacityWarning}
    `),
  ]);
  for (const pool of [...references, ...prefixes]) {
    logger.warn(pool, 'booking-reference-capacity-warning');
  }
}

export function startBookingReferenceCapacityMonitor() {
  if (env.NODE_ENV === 'test') return;
  const run = () => {
    checkCapacity().catch(() => logger.error('booking-reference-capacity-check-failed'));
  };
  run();
  const interval = setInterval(run, CHECK_INTERVAL_MS) as unknown as { unref?: () => void };
  interval.unref?.();
}
