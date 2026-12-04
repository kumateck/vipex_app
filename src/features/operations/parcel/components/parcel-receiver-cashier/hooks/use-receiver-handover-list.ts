import { useEffect, useState } from 'react';
import type {
  ReceiverHandoverPage,
  ReceiverHandoverWatchKey,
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
      const request = watch({
        search: search || undefined,
        after,
        parcelId,
        handoverId,
        since: revision,
        ifChanged: revision ? '1' : undefined,
      });
      current = request;
      const timeout = setTimeout(() => request.abort(), WATCH_TIMEOUT_MS);
      try {
        const result = await request.unwrap();
        if (stopped) return;
        revision = result.revision;
        failures = 0;
        // An unchanged reply keeps the page already shown, including after a transient error.
        if ('unchanged' in result)
          setState((previous) => ({ key, page: previous?.page, failures }));
        else setState({ key, page: result, failures });
        retry = setTimeout(() => void refresh(), 250);
      } catch {
        if (stopped) return;
        failures += 1;
        // Keep the records on screen; back off so a struggling server is not polled every few seconds.
        setState((previous) => ({
          key,
          page: previous?.key === key ? previous.page : undefined,
          failures,
        }));
        retry = setTimeout(() => void refresh(), refreshRetryDelay(failures));
      } finally {
        clearTimeout(timeout);
      }
    };
    void refresh();
    return () => {
      stopped = true;
      current?.abort();
      if (retry) clearTimeout(retry);
    };
  }, [after, handoverId, key, parcelId, search, watch]);

  if (state?.key !== key) return undefined;
  return { ...state, failed: shouldShowRefreshError(Boolean(state.page), state.failures) };
}
