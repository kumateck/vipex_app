import { useEffect } from 'react';
import {
  cancelIncomingCallNotification,
  showIncomingCallNotification,
} from '../services/call-notifications';
import type { IncomingCall } from './use-incoming-call';

/**
 * While the app is in the background, a call that rings through the live connection shows the
 * call notification. Back in the app, the in-app ring screen takes over and the notification goes.
 */
export function useCallNotificationRing(input: {
  incoming: IncomingCall | null;
  appActive: boolean;
}) {
  const offer = input.incoming?.call ?? null;
  const callId = offer?.id ?? null;
  const callerName = input.incoming?.context?.callerName ?? null;
  const isGroup = Boolean(input.incoming?.context?.isGroup);
  const callType = offer?.callType === 'video' ? 'video' : 'audio';
  const createdAt = offer?.createdAt ?? null;
  const background = !input.appActive;
  // Ring once the caller's name is known (it falls back to "Someone" if it cannot load).
  const ready = Boolean(input.incoming?.context);

  useEffect(() => {
    if (!callId || !ready) return undefined;
    if (!background) {
      // A ring push may have shown it already; the in-app ring screen is up now.
      void cancelIncomingCallNotification(callId).catch(() => undefined);
      return undefined;
    }
    void showIncomingCallNotification({
      callId,
      callType,
      callerName: callerName ?? 'Someone',
      isGroup,
      createdAt,
    }).catch(() => undefined);
    // Answered, declined, cancelled, run out, or the app came back to the front.
    return () => {
      void cancelIncomingCallNotification(callId).catch(() => undefined);
    };
  }, [background, callId, callType, callerName, createdAt, isGroup, ready]);
}
