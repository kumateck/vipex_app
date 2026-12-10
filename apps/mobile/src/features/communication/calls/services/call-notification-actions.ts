import notifee, { EventType, type Event } from '@notifee/react-native';
import { authorizedRequestWithRefresh } from '@mobile/lib/api';
import { loadSession, saveSession } from '@mobile/lib/storage';
import { declineCall } from './call-api';
import { CALL_ACTIONS, cancelIncomingCallNotification } from './call-notifications';

export type CallNotificationAction = {
  type: 'open' | 'answer' | 'decline' | 'hang-up';
  callId: string;
  isGroup: boolean;
};

type Handler = (action: CallNotificationAction) => void;

let liveHandler: Handler | null = null;
// Hang up for rooms that are not calls (meetings), by the id their ongoing notification carries.
const hangUps = new Map<string, () => void>();
// Answer pressed before the app's call code is ready (the press started the app).
let waiting: CallNotificationAction | null = null;
// The same press can arrive twice: as an event and as the notification that opened the app.
const handled = new Set<string>();

/** The running app's call code takes notification actions; returns the unregister function. */
export function setCallNotificationHandler(handler: Handler) {
  liveHandler = handler;
  if (waiting) {
    const action = waiting;
    waiting = null;
    handler(action);
  }
  return () => {
    if (liveHandler === handler) liveHandler = null;
  };
}

/** Hang up on the ongoing notification for this id leaves that room; returns the unregister. */
export function setHangUpHandler(id: string, handler: () => void) {
  hangUps.set(id, handler);
  return () => {
    if (hangUps.get(id) === handler) hangUps.delete(id);
  };
}

function actionFor(event: Event): CallNotificationAction | null {
  if (event.type !== EventType.PRESS && event.type !== EventType.ACTION_PRESS) return null;
  const data = event.detail.notification?.data ?? {};
  const callId = typeof data.callId === 'string' ? data.callId : '';
  if (!callId) return null;
  const id = event.detail.pressAction?.id;
  const type =
    id === CALL_ACTIONS.answer
      ? 'answer'
      : id === CALL_ACTIONS.decline
        ? 'decline'
        : id === CALL_ACTIONS.hangUp
          ? 'hang-up'
          : 'open';
  return { type, callId, isGroup: data.isGroup === 'true' };
}

/** Declines with the saved session when the app is not running (the press woke it headless). */
async function declineWithSavedSession(callId: string) {
  const session = await loadSession();
  if (!session.accessToken && !session.refreshToken) return;
  await authorizedRequestWithRefresh(
    session,
    (token) => declineCall(token, callId),
    (next) => saveSession(next),
  );
}

/**
 * Handles presses on the call notifications, from `onBackgroundEvent`, `onForegroundEvent` and
 * the notification that opened the app. Decline works without opening the app.
 */
export async function handleCallNotificationEvent(event: Event) {
  const action = actionFor(event);
  if (!action) return;
  const hangUp = action.type === 'hang-up' ? hangUps.get(action.callId) : undefined;
  if (hangUp) {
    hangUp();
    return;
  }
  const key = `${action.type}:${action.callId}`;
  if (handled.has(key)) return;
  handled.add(key);
  if (action.type !== 'hang-up') {
    await cancelIncomingCallNotification(action.callId).catch(() => undefined);
  }
  if (liveHandler) {
    liveHandler(action);
    return;
  }
  if (action.type === 'decline') {
    // Group calls are not declined for everyone; the ring just stops on this phone.
    if (!action.isGroup) await declineWithSavedSession(action.callId).catch(() => undefined);
    return;
  }
  if (action.type === 'answer') waiting = action;
}

/** The press that started the app, if it was on a call notification. */
export async function handleInitialCallNotification() {
  const initial = await notifee.getInitialNotification().catch(() => null);
  if (!initial) return;
  await handleCallNotificationEvent({
    type: EventType.ACTION_PRESS,
    detail: { notification: initial.notification, pressAction: initial.pressAction },
  });
}
