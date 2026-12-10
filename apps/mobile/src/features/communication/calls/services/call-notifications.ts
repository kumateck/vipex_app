import notifee, {
  AndroidCategory,
  AndroidForegroundServiceType,
  AndroidImportance,
  AndroidVisibility,
} from '@notifee/react-native';
import { PermissionsAndroid, Platform } from 'react-native';
import { ringBody, ringTimeLeft, ringTitle, type RingOffer } from '../utils/ring-offer';

/** Notification button ids; the event handler acts on these. */
export const CALL_ACTIONS = { answer: 'answer', decline: 'decline', hangUp: 'hang-up' } as const;

const RINGING_CHANNEL = 'incoming-calls';
const ONGOING_CHANNEL = 'ongoing-calls';
const ONGOING_ID = 'call-ongoing';
const ICON = 'notification_icon';
// Same tint as the app's other notifications (notification_icon_color).
const ACCENT = '#C05500';

export const ringNotificationId = (callId: string) => `call-ring:${callId}`;

let channelsReady: Promise<void> | null = null;

/** Creates the two call channels once per process. Android keeps their settings after that. */
function ensureChannels() {
  channelsReady ??= (async () => {
    await notifee.createChannel({
      id: RINGING_CHANNEL,
      name: 'Incoming calls',
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      sound: 'default',
      vibration: true,
      vibrationPattern: [300, 900, 600, 900],
    });
    await notifee.createChannel({
      id: ONGOING_CHANNEL,
      name: 'Ongoing calls',
      importance: AndroidImportance.LOW,
      visibility: AndroidVisibility.PUBLIC,
    });
  })().catch((error: unknown) => {
    channelsReady = null;
    throw error;
  });
  return channelsReady;
}

/**
 * Rings the phone while the app is closed or in the background: a full-screen call notification
 * with Decline and Answer. It goes away on its own when the 45 second ring window ends.
 */
export async function showIncomingCallNotification(offer: RingOffer) {
  if (Platform.OS !== 'android') return;
  const timeLeft = ringTimeLeft(offer.createdAt, Date.now());
  if (timeLeft <= 0) return;
  await ensureChannels();
  await notifee.displayNotification({
    id: ringNotificationId(offer.callId),
    title: ringTitle(offer),
    body: ringBody(offer),
    data: { callId: offer.callId, isGroup: String(offer.isGroup), callType: offer.callType },
    android: {
      channelId: RINGING_CHANNEL,
      category: AndroidCategory.CALL,
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      smallIcon: ICON,
      color: ACCENT,
      ongoing: true,
      autoCancel: false,
      loopSound: true,
      timeoutAfter: timeLeft,
      fullScreenAction: { id: 'default' },
      pressAction: { id: 'default', launchActivity: 'default' },
      actions: [
        { title: 'Decline', pressAction: { id: CALL_ACTIONS.decline } },
        {
          title: 'Answer',
          pressAction: { id: CALL_ACTIONS.answer, launchActivity: 'default' },
        },
      ],
    },
  });
}

export async function cancelIncomingCallNotification(callId: string) {
  if (Platform.OS !== 'android') return;
  await notifee.cancelNotification(ringNotificationId(callId));
}

/** Camera is only declared when it is allowed; Android stops the app otherwise. */
async function serviceTypes(video: boolean) {
  const types = [AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_MICROPHONE];
  if (video && (await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA))) {
    types.push(AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_CAMERA);
  }
  return types;
}

/**
 * Keeps the call's microphone (and camera) running while the app is in the background, shown as
 * an ongoing notification that returns to the call when tapped and can hang up.
 */
export async function startOngoingCallNotification(input: {
  callId: string;
  title: string;
  video: boolean;
}) {
  if (Platform.OS !== 'android') return;
  await ensureChannels();
  await notifee.displayNotification({
    id: ONGOING_ID,
    title: input.title,
    body: input.video ? 'Video call in progress' : 'Voice call in progress',
    data: { callId: input.callId },
    android: {
      channelId: ONGOING_CHANNEL,
      category: AndroidCategory.CALL,
      smallIcon: ICON,
      color: ACCENT,
      asForegroundService: true,
      foregroundServiceTypes: await serviceTypes(input.video),
      ongoing: true,
      autoCancel: false,
      pressAction: { id: 'default', launchActivity: 'default' },
      actions: [{ title: 'Hang up', pressAction: { id: CALL_ACTIONS.hangUp } }],
    },
  });
}

export async function stopOngoingCallNotification() {
  if (Platform.OS !== 'android') return;
  await notifee.stopForegroundService();
  await notifee.cancelNotification(ONGOING_ID);
}

/** The service only lives as long as the call; the call code stops it. */
export function registerCallForegroundService() {
  if (Platform.OS !== 'android') return;
  notifee.registerForegroundService(() => new Promise<void>(() => undefined));
}
