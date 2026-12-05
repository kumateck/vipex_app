import 'dotenv/config';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { isApiServerEntry } from './connection-role';
import { resolveDatabasePoolSettings, type DatabasePool } from './pool-settings';
import { createRequestAwareClient } from './request-aware-client';
import { currentDatabaseScope } from './request-scope';

if (process.env.NODE_ENV === 'test' && !process.env.TEST_DATABASE_URL?.trim()) {
  throw new Error('TEST_DATABASE_URL is not set; refusing to use DATABASE_URL during tests');
}

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is not set');
}
const databaseUrl: string = DATABASE_URL;

type PostgresClient = ReturnType<typeof postgres>;
type GlobalWithDb = typeof globalThis & {
  __vipex_sql__?: PostgresClient;
  __vipex_heavy_sql__?: PostgresClient;
};

const globalDb = globalThis as GlobalWithDb;

/** The API server gets statement and idle-in-transaction timeouts; scripts and jobs do not. */
const isApiServer = isApiServerEntry(Bun.main);

function createSqlClient(pool: DatabasePool) {
  return postgres(databaseUrl, {
    ...resolveDatabasePoolSettings(process.env, pool),
    backoff: (retries) => Math.max(0.5, Math.min(0.5 * 2 ** retries, 30)),
  });
}

// Main connection pool for the API (or for a script, when this process is one).
// In dev/hot-reload, persist on globalThis to avoid duplicate pools and reconnect churn.
export const sql = globalDb.__vipex_sql__ ?? createSqlClient(isApiServer ? 'api' : 'script');

// Bulkhead: parcel searches and reports run on this small pool inside the API so they cannot
// take the main pool's connections. Scripts have no such pool and use `sql` for everything.
const heavySql = isApiServer ? (globalDb.__vipex_heavy_sql__ ?? createSqlClient('api-heavy')) : sql;

if (process.env.NODE_ENV !== 'production') {
  globalDb.__vipex_sql__ = sql;
  if (heavySql !== sql) globalDb.__vipex_heavy_sql__ = heavySql;
}

// drizzle() registers its date/JSON type parsers on the client it wraps; this gives the
// heavy pool the same parsing as the main one.
if (heavySql !== sql) drizzle(heavySql);

// Drizzle ORM instance. Queries go to the pool the current request scope selects and are
// cancelled when the HTTP request is aborted (see request-aware-client.ts).
export const db = drizzle(
  createRequestAwareClient(() => (currentDatabaseScope()?.pool === 'heavy' ? heavySql : sql), sql),
);

// Optional: enable pgcrypto for gen_random_uuid() used by Drizzle's defaultRandom() on UUIDs
export async function enablePgcrypto() {
  await sql`create extension if not exists pgcrypto`;
}

// Optional: cleanly close the pools (useful in short-lived scripts)
export async function closeSql() {
  await Promise.all([sql.end({ timeout: 5 }), heavySql !== sql && heavySql.end({ timeout: 5 })]);
  if (process.env.NODE_ENV !== 'production') {
    delete globalDb.__vipex_sql__;
    delete globalDb.__vipex_heavy_sql__;
  }
}
