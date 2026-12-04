import { useEffect, useRef } from 'react';
import { useCommunicationSocket } from '@/features/communication/hooks/use-communication-socket';
import { createPickupQueueRefreshScheduler } from '@/shared/shipments/pickup-queue-refresh-scheduler';

export function useLivePickupQueue(refresh: () => unknown, enabled: boolean, paused = false) {
  const refreshRef = useRef(refresh);
  const pausedRef = useRef(paused);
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
    if (!enabled) return;
    const next = createPickupQueueRefreshScheduler(() => refreshRef.current());
    next.setPaused(pausedRef.current);
    scheduler.current = next;
    return () => {
      next.close();
      scheduler.current = null;
    };
  }, [enabled]);
  useEffect(() => {
    if (!enabled) return;
    if (isConnected) {
      scheduler.current?.request();
      return;
    }
    const fallback = setInterval(() => scheduler.current?.request(), 15_000);
    return () => clearInterval(fallback);
  }, [enabled, isConnected]);
  return isConnected;
}
