import { afterAll, describe, expect, test } from 'bun:test';
import { sql as drizzleSql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { db } from '@/db/config';
import { createRequestAwareClient } from '@/db/request-aware-client';
import { currentDatabaseScope, runInDatabaseScope, runOnHeavyReadPool } from '@/db/request-scope';
import { withDatabaseRequestScope } from '@/server/middlewares/database-request-scope';

const databaseUrl = process.env.TEST_DATABASE_URL!;
const observer = postgres(databaseUrl, { max: 1 });
afterAll(() => observer.end());

type Failure = { code?: string; cause?: { code?: string } };
const failureCode = (error: unknown) => (error as Failure)?.cause?.code ?? (error as Failure)?.code;

// Drizzle queries run when awaited, so tests await them inside the scope, as handlers do.

/** Rejects with the query's failure, or resolves to 'completed' if it finished. */
const settle = (query: Promise<unknown>) =>
  query.then(
    () => 'completed',
    (error: unknown) => failureCode(error),
  );

async function runningSleeps(marker: string) {
  const rows = await observer<{ count: number }[]>`
    select count(*)::int as count from pg_stat_activity
    where state = 'active' and query like ${`%pg_sleep%${marker}%`} and pid <> pg_backend_pid()`;
  return rows[0]?.count ?? 0;
}

async function waitFor(check: () => Promise<boolean>, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await check()) return true;
    await Bun.sleep(25);
  }
  return false;
}

const sleepQuery = (marker: string, seconds = 20) =>
  drizzleSql`select pg_sleep(${seconds}), ${marker}::text as marker -- ${drizzleSql.raw(marker)}`;

describe('database queries follow the HTTP request', () => {
  test('aborting the request cancels its running query in PostgreSQL', async () => {
    const controller = new AbortController();
    const marker = `abort_running_${crypto.randomUUID().slice(0, 8)}`;
    const query = runInDatabaseScope(
      { signal: controller.signal, pool: 'main' },
      async () => await db.execute(sleepQuery(marker)),
    );
    const outcome = settle(query);
    expect(await waitFor(async () => (await runningSleeps(marker)) === 1)).toBe(true);
    const abortedAt = Date.now();
    controller.abort();
    expect(await outcome).toBe('57014');
    expect(Date.now() - abortedAt).toBeLessThan(3000);
    expect(await waitFor(async () => (await runningSleeps(marker)) === 0)).toBe(true);
  });

  test('aborting cancels queries inside a transaction', async () => {
    const controller = new AbortController();
    const marker = `abort_tx_${crypto.randomUUID().slice(0, 8)}`;
    const outcome = settle(
      runInDatabaseScope(
        { signal: controller.signal, pool: 'main' },
        async () => await db.transaction(async (tx) => await tx.execute(sleepQuery(marker))),
      ),
    );
    expect(await waitFor(async () => (await runningSleeps(marker)) === 1)).toBe(true);
    controller.abort();
    expect(await outcome).toBe('57014');
    expect(await waitFor(async () => (await runningSleeps(marker)) === 0)).toBe(true);
  });

  test('a query from an already-aborted request is never sent', async () => {
    const controller = new AbortController();
    controller.abort();
    const marker = `abort_before_${crypto.randomUUID().slice(0, 8)}`;
    const outcome = await settle(
      runInDatabaseScope(
        { signal: controller.signal, pool: 'main' },
        async () => await db.execute(sleepQuery(marker, 1)),
      ),
    );
    expect(outcome).toBe('57014');
    expect(await runningSleeps(marker)).toBe(0);
  });

  test('a query still waiting for a pooled connection is dropped on abort', async () => {
    const single = postgres(databaseUrl, { max: 1 });
    const singleDb = drizzle(createRequestAwareClient(() => single, single));
    const busyMarker = `busy_${crypto.randomUUID().slice(0, 8)}`;
    const busy = settle(singleDb.execute(sleepQuery(busyMarker, 1)));
    try {
      expect(await waitFor(async () => (await runningSleeps(busyMarker)) === 1)).toBe(true);
      const controller = new AbortController();
      const queued = settle(
        runInDatabaseScope(
          { signal: controller.signal, pool: 'main' },
          async () => await singleDb.execute(drizzleSql`select 1`),
        ),
      );
      await Bun.sleep(100);
      controller.abort();
      expect(await queued).toBe('57014');
    } finally {
      await busy;
      await single.end();
    }
  });

  test('queries outside a request scope are not affected', async () => {
    expect(currentDatabaseScope()).toBeUndefined();
    const rows = await db.execute<{ ok: number }>(drizzleSql`select 1 as ok`);
    expect(rows[0]?.ok).toBe(1);
  });

  test('a disconnected HTTP client cancels the query its request started', async () => {
    const marker = `abort_http_${crypto.randomUUID().slice(0, 8)}`;
    const handle = withDatabaseRequestScope(async () => {
      await db.execute(sleepQuery(marker));
      return new Response('done');
    });
    const server = Bun.serve({ port: 0, fetch: handle });
    try {
      const client = new AbortController();
      const response = fetch(`${server.url}v1/shipments/parcels`, { signal: client.signal });
      response.catch(() => undefined);
      expect(await waitFor(async () => (await runningSleeps(marker)) === 1)).toBe(true);
      client.abort();
      expect(await waitFor(async () => (await runningSleeps(marker)) === 0)).toBe(true);
    } finally {
      await server.stop(true);
    }
  });
});

describe('heavy-read bulkhead', () => {
  const main = postgres(databaseUrl, { max: 2, connection: { application_name: 'test-main' } });
  const heavy = postgres(databaseUrl, { max: 1, connection: { application_name: 'test-heavy' } });
  drizzle(heavy);
  const routedDb = drizzle(
    createRequestAwareClient(() => (currentDatabaseScope()?.pool === 'heavy' ? heavy : main), main),
  );
  afterAll(() => Promise.all([main.end(), heavy.end()]));
  const applicationName = async () =>
    (
      await routedDb.execute<{ name: string }>(
        drizzleSql`select current_setting('application_name') as name`,
      )
    )[0]?.name;

  test('heavy reads use their own pool and parse values like the main pool', async () => {
    expect(await applicationName()).toBe('test-main');
    expect(await runOnHeavyReadPool(applicationName)).toBe('test-heavy');
    const { main: fromMain, heavy: fromHeavy } = {
      main: await routedDb.execute(drizzleSql`select now() as at, '{"a":1}'::jsonb as doc`),
      heavy: await runOnHeavyReadPool(
        async () => await routedDb.execute(drizzleSql`select now() as at, '{"a":1}'::jsonb as doc`),
      ),
    };
    expect(typeof fromHeavy[0]?.at).toBe(typeof fromMain[0]?.at);
    expect(fromHeavy[0]?.doc).toEqual(fromMain[0]?.doc);
  });

  test('a saturated heavy pool does not delay main-pool queries', async () => {
    const marker = `heavy_busy_${crypto.randomUUID().slice(0, 8)}`;
    const busy = runOnHeavyReadPool(async () => await routedDb.execute(sleepQuery(marker, 1)));
    try {
      expect(await waitFor(async () => (await runningSleeps(marker)) === 1)).toBe(true);
      const started = Date.now();
      expect(await applicationName()).toBe('test-main');
      expect(Date.now() - started).toBeLessThan(500);
    } finally {
      await busy;
    }
  });

  test('the heavy-read scope keeps the request abort signal', () => {
    const signal = new AbortController().signal;
    runInDatabaseScope({ signal, pool: 'main' }, () =>
      runOnHeavyReadPool(() => expect(currentDatabaseScope()).toEqual({ signal, pool: 'heavy' })),
    );
  });
});
