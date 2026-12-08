import { runInDatabaseScope } from '@/db/request-scope';
import { classifyWorkload } from './request-admission';

/**
 * Runs each API request in a database scope:
 * - its abort signal (client disconnect, proxy timeout, Bun's idle timeout) cancels the
 *   request's `db` queries, so PostgreSQL stops working for a client that has gone;
 * - `/v1/reports` requests use the heavy-read pool, so reports queue among themselves and
 *   cannot take the connections other requests need.
 */
export function withDatabaseRequestScope(
  handle: (request: Request) => Response | Promise<Response>,
) {
  return (request: Request) => {
    const pathname = new URL(request.url).pathname;
    const pool = classifyWorkload(request.method, pathname) === 'reports' ? 'heavy' : 'main';
    return runInDatabaseScope({ signal: request.signal, pool }, () => handle(request));
  };
}
