import notifee from '@notifee/react-native';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useAuth } from '@mobile/providers/auth-provider';
import { declineCall } from '../services/call-api';
import {
  handleCallNotificationEvent,
  handleInitialCallNotification,
  setCallNotificationHandler,
  type CallNotificationAction,
} from '../services/call-notification-actions';
import {
  cancelIncomingCallNotification,
  startOngoingCallNotification,
  stopOngoingCallNotification,
} from '../services/call-notifications';
import { RING_DURATION_MS } from '../utils/call-state';
import type { ActiveCall } from './use-active-call';
import type { IncomingCall } from './use-incoming-call';
import { useCallNotificationRing } from './use-call-notification-ring';

/**
 * Ties the app's calls to Android notifications: rings with a call notification while the app
 * is in the background, takes Answer, Decline and Hang up from notifications, and runs the
 * ongoing-call service so the call keeps its microphone in the background.
 */
export function useCallNotifications(input: {
  incoming: IncomingCall | null;
  active: ActiveCall | null;
  ended: boolean;
  answer: (incoming: IncomingCall, video: boolean) => void;
  dismissOffer: (callId: string) => void;
  leave: () => void;
}) {
  const { withAuth } = useAuth();
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [answerId, setAnswerId] = useState<string | null>(null);
  const latest = useRef(input);
  latest.current = input;

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setAppActive(state === 'active'));
    return () => sub.remove();
  }, []);

  useCallNotificationRing({ incoming: input.incoming, appActive });

  // Presses on call notifications, from the running app or the press that opened it.
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const onAction = (action: CallNotificationAction) => {
      const current = latest.current;
      if (action.type === 'answer') setAnswerId(action.callId);
      if (action.type === 'decline') {
        current.dismissOffer(action.callId);
        if (!action.isGroup) {
          void withAuth((token) => declineCall(token, action.callId)).catch(() => undefined);
        }
      }
      if (action.type === 'hang-up' && current.active?.call.id === action.callId) current.leave();
    };
    const unregister = setCallNotificationHandler(onAction);
    const unsubscribe = notifee.onForegroundEvent(handleCallNotificationEvent);
    void handleInitialCallNotification();
    return () => {
      unregister();
      unsubscribe();
    };
  }, [withAuth]);

  // Answer pressed on the notification: answer once the app has loaded that ringing call.
  const ready = input.incoming?.call.id === answerId && Boolean(input.incoming?.context);
  useEffect(() => {
    if (!answerId) return undefined;
    const incoming = latest.current.incoming;
    if (ready && incoming) {
      setAnswerId(null);
      latest.current.answer(incoming, incoming.call.callType === 'video');
      return undefined;
    }
    // The call stopped ringing before the app was ready.
    const timer = setTimeout(() => setAnswerId(null), RING_DURATION_MS);
    return () => clearTimeout(timer);
  }, [answerId, ready]);

  // The ongoing-call service runs from joining the call until it ends.
  const callId = input.active && !input.ended ? input.active.call.id : null;
  const title = input.active?.context.title ?? 'Call';
  const video = input.active?.call.callType === 'video';
  useEffect(() => {
    if (!callId) return undefined;
    void cancelIncomingCallNotification(callId).catch(() => undefined);
    void startOngoingCallNotification({ callId, title, video }).catch(() => undefined);
    return () => {
      void stopOngoingCallNotification().catch(() => undefined);
    };
  }, [callId, title, video]);
}
