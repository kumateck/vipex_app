import { PermissionsAndroid, Platform } from 'react-native';
import type { LoadedMessaging } from './firebase-messaging';

/** Asks to show notifications (Android 13+ and iOS); returns whether they are allowed. */
export async function ensureNotificationPermission({
  api,
  messaging,
}: LoadedMessaging): Promise<boolean> {
  if (Platform.OS === 'android') {
    if (Platform.Version < 33) return true;
    const result = await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS');
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }
  const status = await api.requestPermission(messaging);
  return (
    status === api.AuthorizationStatus.AUTHORIZED || status === api.AuthorizationStatus.PROVISIONAL
  );
}
