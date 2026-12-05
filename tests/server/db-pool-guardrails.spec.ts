import { describe, expect, test } from 'bun:test';
import { isApiServerEntry } from '@/db/connection-role';
import { resolveDatabasePoolSettings } from '@/db/pool-settings';
import { currentDatabaseScope } from '@/db/request-scope';
import { withDatabaseRequestScope } from '@/server/middlewares/database-request-scope';

const timeouts = (values: Record<string, string>, pool?: 'api' | 'api-heavy' | 'script') => {
  const { connection } = resolveDatabasePoolSettings(values, pool);
  return {
    statement: connection.statement_timeout,
    idle: connection.idle_in_transaction_session_timeout,
    lock: connection.lock_timeout,
  };
};

describe('database pool guardrails', () => {
  test('API pools default to a 30 s statement and 60 s idle-in-transaction timeout', () => {
    expect(timeouts({}, 'api')).toEqual({ statement: 30000, idle: 60000, lock: undefined });
    expect(timeouts({}, 'api-heavy')).toMatchObject({ statement: 30000, idle: 60000 });
  });

  test('scripts and migrations get no timeout unless their own setting is set', () => {
    const apiOnly = { DB_STATEMENT_TIMEOUT_MS: '5000', DB_IDLE_TRANSACTION_TIMEOUT_MS: '9000' };
    expect(timeouts({})).toEqual({ statement: undefined, idle: undefined, lock: undefined });
    expect(timeouts(apiOnly, 'script')).toEqual({
      statement: undefined,
      idle: undefined,
      lock: undefined,
    });
    expect(
      timeouts(
        { DB_SCRIPT_STATEMENT_TIMEOUT_MS: '600000', DB_SCRIPT_IDLE_TRANSACTION_TIMEOUT_MS: '0' },
        'script',
      ),
    ).toEqual({ statement: 600000, idle: 0, lock: undefined });
  });

  test('API timeouts are configurable, zero disables them, and the heavy pool can differ', () => {
    expect(timeouts({ DB_STATEMENT_TIMEOUT_MS: '0' }, 'api').statement).toBe(0);
    expect(timeouts({ DB_STATEMENT_TIMEOUT_MS: '15000' }, 'api-heavy').statement).toBe(15000);
    const both = { DB_STATEMENT_TIMEOUT_MS: '15000', DB_HEAVY_STATEMENT_TIMEOUT_MS: '45000' };
    expect(timeouts(both, 'api').statement).toBe(15000);
    expect(timeouts(both, 'api-heavy').statement).toBe(45000);
    expect(timeouts({ DB_LOCK_TIMEOUT_MS: '3000' }, 'script').lock).toBe(3000);
    expect(() => timeouts({ DB_STATEMENT_TIMEOUT_MS: '30s' }, 'api')).toThrow(
      'DB_STATEMENT_TIMEOUT_MS',
    );
    expect(() => timeouts({ DB_HEAVY_STATEMENT_TIMEOUT_MS: '3600001' }, 'api-heavy')).toThrow(
      'DB_HEAVY_STATEMENT_TIMEOUT_MS',
    );
  });

  test('the heavy-read pool is small, separately sized and named for diagnostics', () => {
    expect(resolveDatabasePoolSettings({}, 'api-heavy')).toMatchObject({
      max: 3,
      connection: { application_name: 'vipex-api-heavy' },
    });
    expect(resolveDatabasePoolSettings({ DB_HEAVY_POOL_MAX: '5' }, 'api-heavy').max).toBe(5);
    expect(resolveDatabasePoolSettings({ DB_HEAVY_POOL_MAX: '5' }, 'api').max).toBe(10);
    expect(() => resolveDatabasePoolSettings({ DB_HEAVY_POOL_MAX: '0' }, 'api-heavy')).toThrow(
      'DB_HEAVY_POOL_MAX',
    );
  });

  test('only the API entry module is treated as the API server', () => {
    expect(isApiServerEntry('/app/src/index.tsx')).toBe(true);
    expect(isApiServerEntry('C:\\vipex\\src\\index.tsx')).toBe(true);
    expect(isApiServerEntry('/app/scripts/migrate.ts')).toBe(false);
    expect(isApiServerEntry('/app/scripts/seed_initial.ts')).toBe(false);
    expect(isApiServerEntry('/app/apps/web/src/index.tsx.bak')).toBe(false);
    expect(isApiServerEntry(undefined)).toBe(false);
  });

  test('reports run on the heavy-read pool with the request signal; others on the main pool', async () => {
    const seen: Record<string, unknown> = {};
    const handle = withDatabaseRequestScope((request) => {
      const scope = currentDatabaseScope();
      seen[new URL(request.url).pathname] = { pool: scope?.pool, signal: scope?.signal };
      return new Response('ok');
    });
    const report = new Request('http://localhost/v1/reports/daily-sales');
    const parcels = new Request('http://localhost/v1/shipments/parcels');
    await handle(report);
    await handle(parcels);
    expect(seen['/v1/reports/daily-sales']).toEqual({ pool: 'heavy', signal: report.signal });
    expect(seen['/v1/shipments/parcels']).toEqual({ pool: 'main', signal: parcels.signal });
  });

  test('scripts/migrate.ts uses its own clients, so no API timeout reaches migrations', async () => {
    const source = await Bun.file('scripts/migrate.ts').text();
    expect(source).not.toMatch(/db\/config|pool-settings|statement_timeout/);
    // Both clients are created with only `{ max: 1 }`: no pool settings, no timeouts.
    expect(source.match(/postgres\([^;]*;/g)).toEqual([
      'postgres(url.toString(), { max: 1 });',
      'postgres(databaseUrl, { max: 1 });',
    ]);
  });
});
