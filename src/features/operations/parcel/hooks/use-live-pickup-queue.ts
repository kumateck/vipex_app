import { useEffect, useRef } from 'react';
import { useCommunicationSocket } from '@/features/communication/hooks/use-communication-socket';
import { createPickupQueueRefreshScheduler } from '@/shared/shipments/pickup-queue-refresh-scheduler';

/**
 * Refreshes a pickup-queue list on socket notices (or every 15 s without a socket).
 * `paused` holds notices and replays one refresh when it lifts (e.g. while a dialog is open).
 * `live = false` drops notices altogether (e.g. while a search is active): the caller
 * refreshes the list itself when it changes the query, so nothing is replayed on resume.
 */
export function useLivePickupQueue(
  refresh: () => unknown,
  enabled: boolean,
  paused = false,
  live = true,
) {
  const refreshRef = useRef(refresh);
  const pausedRef = useRef(paused);
  const wasConnected = useRef(false);
  const scheduler = useRef<ReturnType<typeof createPickupQueueRefreshScheduler> | null>(null);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);
  useEffect(() => {
    pausedRef.current = paused;
    scheduler.current?.setPaused(paused);
  }, [paused]);
  const { isConnected } = useCommunicationSocket({
    enabled,
    pickupQueue: true,
    onPickupQueueChanged: () => scheduler.current?.request(),
  });
  useEffect(() => {
    if (!enabled || !live) return;
    const next = createPickupQueueRefreshScheduler(() => refreshRef.current());
    next.setPaused(pausedRef.current);
    scheduler.current = next;
    return () => {
      next.close();
      scheduler.current = null;
    };
  }, [enabled, live]);
  useEffect(() => {
    const connectedNow = isConnected && !wasConnected.current;
    wasConnected.current = isConnected;
    if (!enabled || !live) return;
    if (isConnected) {
      // Catch up on notices missed while the socket was connecting.
      if (connectedNow) scheduler.current?.request();
      return;
    }
    const fallback = setInterval(() => scheduler.current?.request(), 15_000);
    return () => clearInterval(fallback);
  }, [enabled, isConnected, live]);
  return isConnected;
}
