import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { runOnHeavyReadPool } from '@/db/request-scope';
import type { DbExecutor } from '../parcel-repositories/parcel-repository.types';

/** Longest a parcel search may run in PostgreSQL before it is cancelled. */
export const PARCEL_SEARCH_STATEMENT_TIMEOUT = '20s';

/**
 * Runs a parcel search on one connection with a statement timeout, so a slow search fails
 * instead of holding a pooled connection. On 2026-12-05 seven runaway searches held the pool
 * for over 40 minutes and every other request queued behind them. A caller's own transaction
 * is used as is: `set local` there would also limit the caller's later statements.
 * Otherwise the search runs on the heavy-read pool (DB_HEAVY_POOL_MAX), so concurrent searches
 * wait for one another instead of taking the main pool's connections.
 */
export function withParcelSearchTimeout<T>(
  executor: DbExecutor,
  run: (executor: DbExecutor) => Promise<T>,
): Promise<T> {
  if (executor !== db) return run(executor);
  return runOnHeavyReadPool(() =>
    db.transaction(async (tx) => {
      await tx.execute(
        sql`select set_config('statement_timeout', ${PARCEL_SEARCH_STATEMENT_TIMEOUT}, true)`,
      );
      return run(tx);
    }),
  );
}
