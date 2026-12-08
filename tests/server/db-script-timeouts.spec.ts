import { afterAll, describe, expect, test } from 'bun:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import postgres from 'postgres';
import { resolveDatabasePoolSettings } from '@/db/pool-settings';

const databaseUrl = process.env.TEST_DATABASE_URL!;
const serverDefaults = postgres(databaseUrl, { max: 1 });
afterAll(() => serverDefaults.end());

async function serverDefault(name: string) {
  const [row] = await serverDefaults.unsafe<{ setting: string }[]>(
    `select current_setting('${name}') as setting`,
  );
  return row?.setting;
}

const apiOnlyLimits = { DB_STATEMENT_TIMEOUT_MS: '1', DB_IDLE_TRANSACTION_TIMEOUT_MS: '1' };

/** Exit code of a child Bun process. Its stdout is not read: Bun's test runner here drops it. */
function runBun(args: string[], env: Record<string, string>) {
  const child = Bun.spawn(['bun', ...args], {
    env: { ...process.env, ...env },
    stdout: 'ignore',
    stderr: 'ignore',
  });
  return child.exited;
}

describe('API connection timeouts', () => {
  test('API connections reach PostgreSQL with the statement and idle-transaction limits', async () => {
    const api = postgres(databaseUrl, { ...resolveDatabasePoolSettings({}, 'api'), max: 1 });
    try {
      const [row] = await api<{ statement: string; idle: string }[]>`
        select current_setting('statement_timeout') as statement,
          current_setting('idle_in_transaction_session_timeout') as idle`;
      expect(row).toEqual({ statement: '30s', idle: '1min' });
    } finally {
      await api.end();
    }
  });

  test('an API statement past the limit is cancelled by PostgreSQL', async () => {
    const settings = resolveDatabasePoolSettings({ DB_STATEMENT_TIMEOUT_MS: '150' }, 'api');
    const api = postgres(databaseUrl, { ...settings, max: 1 });
    try {
      const error = (await api`select pg_sleep(5)`.catch((e: unknown) => e)) as { code?: string };
      expect(error.code).toBe('57014');
    } finally {
      await api.end();
    }
  });

  test('a script importing the shared pool does not inherit API timeouts', async () => {
    const output = join(tmpdir(), `vipex-script-timeouts-${crypto.randomUUID()}.json`);
    const script = `import { sql, closeSql } from './src/db/config';
      const [row] = await sql\`select current_setting('statement_timeout') as s,
        current_setting('idle_in_transaction_session_timeout') as i\`;
      await Bun.write(process.env.OUTPUT_FILE, JSON.stringify(row)); await closeSql();`;
    expect(await runBun(['-e', script], { ...apiOnlyLimits, OUTPUT_FILE: output })).toBe(0);
    const file = Bun.file(output);
    expect(await file.json()).toEqual({
      s: await serverDefault('statement_timeout'),
      i: await serverDefault('idle_in_transaction_session_timeout'),
    });
    await file.delete();
  });

  test('scripts/migrate.ts still succeeds when 1 ms API timeouts are configured', async () => {
    // migrate.ts exits 1 on any migration error.
    const env = { ...apiOnlyLimits, MIGRATE_TARGET: 'test' };
    expect(await runBun(['scripts/migrate.ts'], env)).toBe(0);
  }, 60_000);
});
