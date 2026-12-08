import { positiveEnvInteger } from '../server/utils/positive-env-integer';

/**
 * Which connection pool a client serves:
 * - `api`: the API server's main pool;
 * - `api-heavy`: the API server's small pool for parcel searches and reports;
 * - `script`: migrations, seeds, jobs and other one-off processes.
 */
export type DatabasePool = 'api' | 'api-heavy' | 'script';

/** API statements longer than this are cancelled by PostgreSQL unless overridden. */
export const DEFAULT_API_STATEMENT_TIMEOUT_MS = 30_000;
/** API sessions idle inside an open transaction longer than this are ended by PostgreSQL. */
export const DEFAULT_API_IDLE_TRANSACTION_TIMEOUT_MS = 60_000;

type TimeoutParameter =
  | 'statement_timeout'
  | 'idle_in_transaction_session_timeout'
  | 'lock_timeout';

type TimeoutSetting = {
  parameter: TimeoutParameter;
  /** Env names tried in order; the first one set wins. */
  names: Record<DatabasePool, string[]>;
  /** Used when none of the names is set; `undefined` keeps the PostgreSQL setting. */
  defaults: Record<DatabasePool, number | undefined>;
};

const apiDefaults = (value: number) => ({ api: value, 'api-heavy': value, script: undefined });

const settings: TimeoutSetting[] = [
  {
    parameter: 'statement_timeout',
    names: {
      api: ['DB_STATEMENT_TIMEOUT_MS'],
      'api-heavy': ['DB_HEAVY_STATEMENT_TIMEOUT_MS', 'DB_STATEMENT_TIMEOUT_MS'],
      script: ['DB_SCRIPT_STATEMENT_TIMEOUT_MS'],
    },
    defaults: apiDefaults(DEFAULT_API_STATEMENT_TIMEOUT_MS),
  },
  {
    parameter: 'idle_in_transaction_session_timeout',
    names: {
      api: ['DB_IDLE_TRANSACTION_TIMEOUT_MS'],
      'api-heavy': ['DB_IDLE_TRANSACTION_TIMEOUT_MS'],
      script: ['DB_SCRIPT_IDLE_TRANSACTION_TIMEOUT_MS'],
    },
    defaults: apiDefaults(DEFAULT_API_IDLE_TRANSACTION_TIMEOUT_MS),
  },
  {
    parameter: 'lock_timeout',
    names: {
      api: ['DB_LOCK_TIMEOUT_MS'],
      'api-heavy': ['DB_LOCK_TIMEOUT_MS'],
      script: ['DB_LOCK_TIMEOUT_MS'],
    },
    defaults: { api: undefined, 'api-heavy': undefined, script: undefined },
  },
];

/**
 * Per-connection timeouts sent as startup parameters. API pools get a statement and
 * idle-in-transaction limit by default so one slow query cannot hold a connection for long;
 * scripts and migrations get neither unless their own `DB_SCRIPT_*` setting is set.
 * Values are milliseconds from 0 to 3,600,000; 0 disables that timeout on the connection.
 */
export function resolveConnectionTimeouts(
  values: Record<string, string | undefined>,
  pool: DatabasePool,
): Partial<Record<TimeoutParameter, number>> {
  const resolved: Partial<Record<TimeoutParameter, number>> = {};
  for (const { parameter, names, defaults } of settings) {
    const name = names[pool].find((candidate) => values[candidate] !== undefined);
    const value = name
      ? positiveEnvInteger(values, name, { defaultValue: 0, min: 0, max: 3_600_000 })
      : defaults[pool];
    if (value !== undefined) resolved[parameter] = value;
  }
  return resolved;
}
