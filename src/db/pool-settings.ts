import { positiveEnvInteger } from '../server/utils/positive-env-integer';
import { resolveConnectionTimeouts, type DatabasePool } from './connection-timeouts';

export type { DatabasePool } from './connection-timeouts';

/**
 * postgres.js options for one pool. `api` and `script` share `DB_POOL_MAX`; `api-heavy` is the
 * API's separate pool for parcel searches and reports (`DB_HEAVY_POOL_MAX`, default 3), so heavy
 * reads queue among themselves instead of taking the connections other requests need.
 */
export function resolveDatabasePoolSettings(
  values: Record<string, string | undefined>,
  pool: DatabasePool = 'script',
) {
  const applicationName = values.DB_APPLICATION_NAME ?? 'vipex-api';
  if (!/^[A-Za-z0-9_.-]{1,63}$/.test(applicationName)) {
    throw new Error(
      'DB_APPLICATION_NAME must contain 1–63 letters, digits, dots, hyphens or underscores',
    );
  }

  return {
    max:
      pool === 'api-heavy'
        ? positiveEnvInteger(values, 'DB_HEAVY_POOL_MAX', { defaultValue: 3, max: 20 })
        : positiveEnvInteger(values, 'DB_POOL_MAX', { defaultValue: 10, max: 50 }),
    connect_timeout: positiveEnvInteger(values, 'DB_CONNECT_TIMEOUT_SECONDS', {
      defaultValue: 30,
      max: 120,
    }),
    idle_timeout: positiveEnvInteger(values, 'DB_IDLE_TIMEOUT_SECONDS', {
      defaultValue: 20,
      max: 3600,
    }),
    max_lifetime: positiveEnvInteger(values, 'DB_MAX_LIFETIME_SECONDS', {
      defaultValue: 1800,
      max: 86400,
    }),
    connection: {
      application_name:
        pool === 'api-heavy' ? `${applicationName}-heavy`.slice(0, 63) : applicationName,
      jit: 'off',
      max_parallel_workers_per_gather: '0',
      ...resolveConnectionTimeouts(values, pool),
    },
  };
}
