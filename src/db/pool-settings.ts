import { positiveEnvInteger } from '../server/utils/positive-env-integer';

export function resolveDatabasePoolSettings(values: Record<string, string | undefined>) {
  const applicationName = values.DB_APPLICATION_NAME ?? 'vipex-api';
  if (!/^[A-Za-z0-9_.-]{1,63}$/.test(applicationName)) {
    throw new Error(
      'DB_APPLICATION_NAME must contain 1–63 letters, digits, dots, hyphens or underscores',
    );
  }

  const timeouts = [
    ['DB_STATEMENT_TIMEOUT_MS', 'statement_timeout'],
    ['DB_LOCK_TIMEOUT_MS', 'lock_timeout'],
    ['DB_IDLE_TRANSACTION_TIMEOUT_MS', 'idle_in_transaction_session_timeout'],
  ] as const;
  return {
    max: positiveEnvInteger(values, 'DB_POOL_MAX', { defaultValue: 10, max: 50 }),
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
      application_name: applicationName,
      jit: 'off',
      max_parallel_workers_per_gather: '0',
      ...Object.fromEntries(
        timeouts.flatMap(([setting, parameter]) =>
          values[setting] === undefined
            ? []
            : [
                [
                  parameter,
                  String(
                    positiveEnvInteger(values, setting, {
                      defaultValue: 0,
                      min: 0,
                      max: 3_600_000,
                    }),
                  ),
                ],
              ],
        ),
      ),
    },
  };
}
