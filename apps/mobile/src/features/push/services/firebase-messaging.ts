import { getApps } from '@react-native-firebase/app';
import * as messagingApi from '@react-native-firebase/messaging';
import type { Messaging } from '@react-native-firebase/messaging';

export type MessagingModule = typeof messagingApi;
export type LoadedMessaging = { api: MessagingModule; messaging: Messaging };

let cached: LoadedMessaging | null | undefined;

/**
 * Firebase Messaging when a Firebase project is configured (android/app/google-services.json in
 * the build); otherwise null, and push stays off.
 */
export async function loadMessaging(): Promise<LoadedMessaging | null> {
  if (cached === undefined) {
    try {
      cached = getApps().length
        ? { api: messagingApi, messaging: messagingApi.getMessaging() }
        : null;
    } catch {
      cached = null;
    }
  }
  return cached;
}
