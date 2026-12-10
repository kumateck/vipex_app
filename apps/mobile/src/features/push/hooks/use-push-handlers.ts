import { useEffect } from 'react';
import type { RemoteMessage } from '@react-native-firebase/messaging';
import { notifySuccess } from '@mobile/lib/notify';
import { router } from '@mobile/navigation/router-compat';
import { useAuth } from '@mobile/providers/auth-provider';
import { resolveNotificationDeepLink } from '@mobile/providers/notification-deep-link';
import { loadMessaging } from '../services/firebase-messaging';
import { isConversationOpen } from '../utils/open-conversation';
import { foregroundText, pushData, routeForTarget } from '../utils/push-payload';

function openFromMessage(message: RemoteMessage | null) {
  if (!message) return;
  const route = routeForTarget(resolveNotificationDeepLink(pushData(message.data)));
  if (route) router.push(route as never);
}

/**
 * While signed in: shows a notice for pushes that arrive with the app open, and opens the
 * conversation (or voice room) when a notification is tapped, including one that started the app.
 */
export function usePushHandlers() {
  const { session } = useAuth();
  const signedIn = Boolean(session.accessToken);

  useEffect(() => {
    if (!signedIn) return undefined;
    let cancelled = false;
    const cleanups: (() => void)[] = [];
    void (async () => {
      const loaded = await loadMessaging();
      if (!loaded || cancelled) return;
      const { api, messaging } = loaded;
      cleanups.push(
        api.onMessage(messaging, (message) => {
          const data = pushData(message.data);
          // The open conversation already shows new messages as they arrive.
          if (isConversationOpen(data.threadId)) return;
          // Calls ring on their own screen from the live connection.
          if (data.ring === 'true') return;
          const text = foregroundText({
            title: message.notification?.title,
            body: message.notification?.body,
            type: data.type,
          });
          notifySuccess(text.message, text.title);
        }),
      );
      cleanups.push(api.onNotificationOpenedApp(messaging, openFromMessage));
      const initial = await api.getInitialNotification(messaging).catch(() => null);
      if (!cancelled) openFromMessage(initial);
    })();
    return () => {
      cancelled = true;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [signedIn]);
}
