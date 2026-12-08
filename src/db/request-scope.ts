import { AsyncLocalStorage } from 'node:async_hooks';

export type DatabaseRequestScope = {
  /** Aborts when the HTTP client disconnects; queries issued in this scope are then cancelled. */
  signal?: AbortSignal;
  /** `heavy` routes this scope's `db` queries to the small heavy-read pool. */
  pool: 'main' | 'heavy';
};

const storage = new AsyncLocalStorage<DatabaseRequestScope>();

export function currentDatabaseScope(): DatabaseRequestScope | undefined {
  return storage.getStore();
}

export function runInDatabaseScope<T>(scope: DatabaseRequestScope, run: () => T): T {
  return storage.run(scope, run);
}

/** Runs `run` with its `db` queries on the heavy-read pool, keeping the request's abort signal. */
export function runOnHeavyReadPool<T>(run: () => T): T {
  return storage.run({ ...storage.getStore(), pool: 'heavy' }, run);
}
