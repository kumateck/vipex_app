import { sql } from '@/db/config';
import { logger } from '@/server/utils/logger';

type Scope = { companyId: string; branchId: string };

/** PostgreSQL channel that tells every API process a branch's handovers changed. */
export const RECEIVER_HANDOVER_CHANNEL = 'vipex_receiver_handover';

const bootId = crypto.randomUUID();
const branches = new Map<string, { version: number; listeners: Set<() => void> }>();
const WAIT_MS = 4_000;
const LIST_RECHECK_MS = 15_000;

function branchChanges({ companyId, branchId }: Scope) {
  const key = `${companyId}:${branchId}`;
  let state = branches.get(key);
  if (!state) {
    state = { version: 0, listeners: new Set() };
    branches.set(key, state);
  }
  return state;
}

export function signalReceiverHandoverChange(scope: Scope) {
  const state = branchChanges(scope);
  state.version += 1;
  for (const listener of state.listeners) listener();
  // Open screens subscribed over the WebSocket refresh on this; a lost notice is caught by their
  // slow safety refresh, so a failure here never fails the write that caused it.
  sql
    .notify(RECEIVER_HANDOVER_CHANNEL, JSON.stringify([scope.companyId, scope.branchId]))
    .catch((error: unknown) => logger.warn({ error }, 'Receiver handover change notice failed'));
}

export async function waitForReceiverHandoverChange(
  scope: Scope,
  since?: string,
  {
    signal,
    exactHandover = false,
    wait = true,
  }: {
    signal?: AbortSignal;
    exactHandover?: boolean;
    wait?: boolean;
  } = {},
) {
  const state = branchChanges(scope);
  const revisionPrefix = () => `${bootId}:${state.version}:`;
  const prefix = revisionPrefix();
  const startedAt = Date.now();
  const readAt = since?.startsWith(prefix) ? Number(since.slice(prefix.length)) : NaN;
  const recheckAfter = exactHandover ? WAIT_MS : LIST_RECHECK_MS;
  const recheckAt = readAt + recheckAfter;
  const matches = Number.isSafeInteger(readAt) && readAt > 0 && readAt <= startedAt;

  if (wait && matches && recheckAt > startedAt && !signal?.aborted) {
    await new Promise<void>((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        state.listeners.delete(finish);
        signal?.removeEventListener('abort', finish);
        resolve();
      };
      const timer = setTimeout(finish, Math.min(WAIT_MS, recheckAt - startedAt));
      state.listeners.add(finish);
      signal?.addEventListener('abort', finish, { once: true });
    });
  }
  const now = Date.now();
  const currentPrefix = revisionPrefix();
  // Local writes wake watchers early. Re-read periodically to catch writes on other processes.
  if (since && matches && currentPrefix === prefix && now < recheckAt) {
    return { revision: since, changed: false };
  }
  return { revision: `${currentPrefix}${now}`, changed: true };
}
