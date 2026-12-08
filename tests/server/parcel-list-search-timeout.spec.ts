import { describe, expect, test } from 'bun:test';
import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { currentDatabaseScope } from '@/db/request-scope';
import {
  PARCEL_SEARCH_STATEMENT_TIMEOUT,
  withParcelSearchTimeout,
} from '@/server/features/shipments/parcel-list/parcel-list-search-timeout';

async function statementTimeout(executor: Pick<typeof db, 'execute'>) {
  const rows = await executor.execute<{ statement_timeout: string }>(sql`show statement_timeout`);
  return rows[0]?.statement_timeout;
}

describe('parcel search statement timeout', () => {
  test('limits the search statements and resets afterwards', async () => {
    const before = await statementTimeout(db);
    const inside = await withParcelSearchTimeout(db, (tx) => statementTimeout(tx));
    expect(inside).toBe(PARCEL_SEARCH_STATEMENT_TIMEOUT);
    expect(await statementTimeout(db)).toBe(before);
  });

  test('cancels a search that runs past the limit', async () => {
    const run = withParcelSearchTimeout(db, async (tx) => {
      await tx.execute(sql`select set_config('statement_timeout', '100ms', true)`);
      await tx.execute(sql`select pg_sleep(2)`);
    });
    // 57014 is PostgreSQL's query_canceled (statement timeout); drizzle wraps it as the cause.
    const error = (await run.catch((e: unknown) => e)) as { cause?: { code?: string } };
    expect(error?.cause?.code).toBe('57014');
  });

  test('runs on the heavy-read pool so searches cannot take the main pool', async () => {
    expect(await withParcelSearchTimeout(db, async () => currentDatabaseScope()?.pool)).toBe(
      'heavy',
    );
    expect(currentDatabaseScope()).toBeUndefined();
  });

  test("leaves a caller's own transaction unchanged", async () => {
    await db.transaction(async (tx) => {
      const before = await statementTimeout(tx);
      expect(await withParcelSearchTimeout(tx, (inner) => statementTimeout(inner))).toBe(before);
    });
  });
});
