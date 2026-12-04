import { useEffect, useRef, useState } from 'react';
import { useCommunicationSocket } from '@/features/communication/hooks/use-communication-socket';
import {
  RECEIVER_HANDOVER_DIALOG_POLL_MS,
  RECEIVER_HANDOVER_LIST_POLL_MS,
  RECEIVER_HANDOVER_PUSH_SAFETY_POLL_MS,
  type ReceiverHandoverPage,
  type ReceiverHandoverWatchKey,
} from '@/shared/shipments/receiver-cashier-signature';
import { refreshRetryDelay, shouldShowRefreshError } from '@/shared/realtime/refresh-backoff';
import { useWatchReceiverHandoversMutation } from '../services';

const WATCH_TIMEOUT_MS = 10_000;

export function useReceiverHandoverList(
  search: string,
  after?: string,
  pending?: ReceiverHandoverWatchKey,
) {
  const { parcelId, handoverId } = pending ?? {};
  // A change notice over the branch WebSocket refreshes at once, so polling only backs it up.
  const changedRef = useRef<() => void>(undefined);
  const { isConnected } = useCommunicationSocket({
    pickupQueue: true,
    onReceiverHandoverChanged: () => changedRef.current?.(),
  });
  const pollMs = isConnected
    ? RECEIVER_HANDOVER_PUSH_SAFETY_POLL_MS
    : parcelId && handoverId
      ? RECEIVER_HANDOVER_DIALOG_POLL_MS
      : RECEIVER_HANDOVER_LIST_POLL_MS;
  const [watch] = useWatchReceiverHandoversMutation({ selectFromResult: () => ({}) });
  const key = JSON.stringify([search, after, parcelId, handoverId]);
  const [state, setState] = useState<{
    key: string;
    page?: ReceiverHandoverPage;
    failures: number;
  }>();

  useEffect(() => {
    let stopped = false;
    let revision: string | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let current: ReturnType<typeof watch> | undefined;
    let failures = 0;
    let again = false;
    let pushed = false;
    const refresh = async () => {
      if (current) again = true;
      if (stopped || current || document.hidden) return;
      // After a push, skip the revision check: another API process may have made the change.
      const known = pushed ? undefined : revision;
      again = false;
      pushed = false;
      let delay = pollMs;
      const request = watch({
        search: search || undefined,
        after,
        parcelId,
        handoverId,
        since: known,
        ifChanged: known ? '1' : undefined,
        wait: '0',
      });
      current = request;
      const timeout = setTimeout(() => request.abort(), WATCH_TIMEOUT_MS);
      try {
        const result = await request.unwrap();
        if (stopped) return;
        revision = result.revision;
        if (!('unchanged' in result)) {
          setState({ key, page: result, failures: 0 });
        } else if (failures) {
          setState((previous) => (previous?.key === key ? { ...previous, failures: 0 } : previous));
        }
        failures = 0;
      } catch {
        if (stopped) return;
        const failedAttempts = ++failures;
        // Keep the records on screen; back off so a struggling server is not polled every few seconds.
        setState((previous) => ({
          key,
          page: previous?.key === key ? previous.page : undefined,
          failures: failedAttempts,
        }));
        delay = refreshRetryDelay(failedAttempts);
      } finally {
        current = undefined;
        clearTimeout(timeout);
        // A notice that arrived mid-request is answered straight away.
        if (!stopped && !document.hidden)
          retry = setTimeout(() => void refresh(), again && !failures ? 0 : delay);
      }
    };
    changedRef.current = () => {
      pushed = true;
      clearTimeout(retry);
      void refresh();
    };
    const onVisibilityChange = () => {
      clearTimeout(retry);
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    void refresh();
    return () => {
      stopped = true;
      changedRef.current = undefined;
      current?.abort();
      clearTimeout(retry);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [after, handoverId, key, parcelId, pollMs, search, watch]);

  if (state?.key !== key) return undefined;
  return { ...state, failed: shouldShowRefreshError(Boolean(state.page), state.failures) };
}
