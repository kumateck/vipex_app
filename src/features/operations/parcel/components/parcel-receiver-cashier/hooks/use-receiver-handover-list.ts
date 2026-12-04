import { useEffect, useState } from 'react';
import {
  RECEIVER_HANDOVER_DIALOG_POLL_MS,
  RECEIVER_HANDOVER_LIST_POLL_MS,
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
  const pollMs =
    parcelId && handoverId ? RECEIVER_HANDOVER_DIALOG_POLL_MS : RECEIVER_HANDOVER_LIST_POLL_MS;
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
    const refresh = async () => {
      if (stopped || current || document.hidden) return;
      let delay = pollMs;
      const request = watch({
        search: search || undefined,
        after,
        parcelId,
        handoverId,
        since: revision,
        ifChanged: revision ? '1' : undefined,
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
        if (!stopped && !document.hidden) retry = setTimeout(() => void refresh(), delay);
      }
    };
    const onVisibilityChange = () => {
      clearTimeout(retry);
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    void refresh();
    return () => {
      stopped = true;
      current?.abort();
      clearTimeout(retry);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [after, handoverId, key, parcelId, pollMs, search, watch]);

  if (state?.key !== key) return undefined;
  return { ...state, failed: shouldShowRefreshError(Boolean(state.page), state.failures) };
}
