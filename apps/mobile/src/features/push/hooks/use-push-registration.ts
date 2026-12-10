import { useEffect } from 'react';
import { Platform } from 'react-native';
import {
  registerCommunicationPushToken,
  unregisterCommunicationPushToken,
} from '@mobile/features/communication/services';
import { registerLogoutTask } from '@mobile/lib/logout-tasks';
import { useAuth } from '@mobile/providers/auth-provider';
import { loadMessaging } from '../services/firebase-messaging';
import { ensureNotificationPermission } from '../services/notification-permission';

const platform = Platform.OS === 'ios' ? 'ios' : 'android';

/**
 * While signed in: ask for permission, register this device's push token with the server,
 * follow token refreshes, and remove the token on sign-out. Does nothing when push is off.
 */
export function usePushRegistration() {
  const { session, withAuth } = useAuth();
  const userId = session.user?.sub ?? session.user?.id ?? null;

  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    let currentToken: string | null = null;
    const cleanups: (() => void)[] = [];

    const register = (token: string) => {
      currentToken = token;
      withAuth((accessToken) =>
        registerCommunicationPushToken(accessToken, { token, platform }),
      ).catch(() => undefined);
    };

    void (async () => {
      const loaded = await loadMessaging();
      if (!loaded || cancelled) return;
      if (!(await ensureNotificationPermission(loaded).catch(() => false)) || cancelled) return;
      const token = await loaded.api.getToken(loaded.messaging).catch(() => null);
      if (!token || cancelled) return;
      register(token);
      cleanups.push(loaded.api.onTokenRefresh(loaded.messaging, register));
      cleanups.push(
        registerLogoutTask(async (accessToken) => {
          if (!currentToken) return;
          await unregisterCommunicationPushToken(accessToken, { token: currentToken }).catch(
            () => undefined,
          );
          await loaded.api.deleteToken(loaded.messaging).catch(() => undefined);
        }),
      );
    })();

    return () => {
      cancelled = true;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [userId, withAuth]);
}
