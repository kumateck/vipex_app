import { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { usePickupQueueRealtime } from '@mobile/features/operations/queue-management/components/pickup-queue-realtime-provider';
import { observePickupQueue } from '@mobile/features/operations/queue-management/services';

export function usePickupQueueRefresh(refresh: () => void | Promise<void>, enabled = true) {
  const { connected, subscribe } = usePickupQueueRealtime();
  useFocusEffect(
    useCallback(
      () => (enabled ? observePickupQueue(refresh, connected, subscribe) : undefined),
      [connected, enabled, refresh, subscribe],
    ),
  );
  return connected;
}
