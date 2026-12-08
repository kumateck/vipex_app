import type postgres from 'postgres';
import { currentDatabaseScope } from './request-scope';

type PgClient = ReturnType<typeof postgres>;
type Cancellable = { cancel(): unknown };
type ClientMethod = (...args: unknown[]) => unknown;

/** Thrown instead of starting a query once the request that issued it has been aborted. */
export class DatabaseRequestAbortedError extends Error {
  readonly code = '57014';
  constructor() {
    super('canceling statement because the HTTP request was aborted');
    this.name = 'DatabaseRequestAbortedError';
  }
}

/**
 * Cancels `query` when the current request aborts. postgres.js `cancel()` drops a query still
 * waiting for a pooled connection, or sends a PostgreSQL cancel request on a separate socket for
 * one already running, so neither path needs a pool connection.
 */
function cancelOnAbort<Q extends Cancellable>(query: Q): Q {
  const signal = currentDatabaseScope()?.signal;
  if (!signal) return query;
  signal.addEventListener(
    'abort',
    () => {
      Promise.resolve(query.cancel()).catch(() => undefined);
    },
    { once: true },
  );
  return query;
}

function throwIfAborted() {
  if (currentDatabaseScope()?.signal?.aborted) throw new DatabaseRequestAbortedError();
}

/** Wraps the callback of `begin`/`savepoint` so queries inside the transaction are cancellable. */
function wrapTransactionCallback(args: unknown[]) {
  const run = args.at(-1) as (tx: PgClient) => unknown;
  return [...args.slice(0, -1), (tx: PgClient) => run(createRequestAwareClient(() => tx, tx))];
}

/**
 * A postgres.js client for drizzle that, per call, (1) sends `db` queries to the pool the current
 * request scope selects (see request-scope.ts) and (2) cancels them when the HTTP request is
 * aborted. Outside a request scope it behaves exactly like the client `pick` returns. Drizzle
 * only uses `unsafe`, `begin`, `savepoint`, `options` and `end` on its client.
 */
export function createRequestAwareClient(pick: () => PgClient, base: PgClient): PgClient {
  return new Proxy(base, {
    apply(_base, thisArg, args) {
      throwIfAborted();
      return cancelOnAbort(Reflect.apply(pick(), thisArg, args) as Cancellable);
    },
    get(_base, prop) {
      const target = pick();
      const value = Reflect.get(target, prop, target) as unknown;
      if (typeof value !== 'function') return value;
      const method = value as ClientMethod;
      if (prop === 'unsafe') {
        return (...args: unknown[]) => {
          throwIfAborted();
          return cancelOnAbort(method.apply(target, args) as Cancellable);
        };
      }
      if (prop === 'begin' || prop === 'savepoint') {
        return (...args: unknown[]) => {
          throwIfAborted();
          return method.apply(target, wrapTransactionCallback(args));
        };
      }
      return method.bind(target);
    },
  });
}
