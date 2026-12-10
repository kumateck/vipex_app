import { getApps } from '@react-native-firebase/app';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import { showIncomingCallNotification } from '@mobile/features/communication/calls/services/call-notifications';
import { ringOfferFromPush } from '@mobile/features/communication/calls/utils/ring-offer';

/**
 * Registers the handler synchronously at start-up. Notification messages are shown by the
 * system. Call pushes carry data only, so the handler rings the phone with the app's own call
 * notification. Skipped when the build has no Firebase project.
 */
export function registerBackgroundMessageHandler() {
  try {
    if (!getApps().length) return;
    setBackgroundMessageHandler(getMessaging(), async (message) => {
      const offer = ringOfferFromPush(message.data);
      if (offer) await showIncomingCallNotification(offer).catch(() => undefined);
    });
  } catch {
    // Push stays off if Firebase cannot start.
  }
}
