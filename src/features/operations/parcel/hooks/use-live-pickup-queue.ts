import { useEffect, useRef } from 'react';
import { useCommunicationSocket } from '@/features/communication/hooks/use-communication-socket';
import { createPickupQueueRefreshScheduler } from '@/shared/shipments/pickup-queue-refresh-scheduler';

export function useLivePickupQueue(refresh: () => unknown, enabled: boolean) {
  const refreshRef = useRef(refresh);
  const scheduler = useRef<ReturnType<typeof createPickupQueueRefreshScheduler> | null>(null);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);
  const { isConnected } = useCommunicationSocket({
    enabled,
    pickupQueue: true,
    onPickupQueueChanged: () => scheduler.current?.request(),
  });
  useEffect(() => {
    if (!enabled) return;
    const next = createPickupQueueRefreshScheduler(() => refreshRef.current());
    scheduler.current = next;
    if (isConnected) next.request();
    const fallback = isConnected ? undefined : setInterval(next.request, 15_000);
    return () => {
      clearInterval(fallback);
      next.close();
      scheduler.current = null;
    };
  }, [enabled, isConnected]);
  return isConnected;
}
