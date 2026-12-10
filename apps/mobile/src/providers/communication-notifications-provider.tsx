import type { PropsWithChildren } from 'react';
import { PickupQueueRealtimeProvider } from '@mobile/features/operations/queue-management/components/pickup-queue-realtime-provider';
import { PushNotifications } from '@mobile/features/push';
import { RiderAssignmentRealtimeProvider } from '@mobile/features/rider/assignment-realtime';

/**
 * Realtime providers plus push notifications (Firebase Cloud Messaging). Push only runs in a
 * build that includes Firebase and its project file; otherwise it stays off quietly.
 */
export function CommunicationNotificationsProvider({ children }: PropsWithChildren) {
  return (
    <RiderAssignmentRealtimeProvider>
      <PickupQueueRealtimeProvider>
        <PushNotifications />
        {children}
      </PickupQueueRealtimeProvider>
    </RiderAssignmentRealtimeProvider>
  );
}
