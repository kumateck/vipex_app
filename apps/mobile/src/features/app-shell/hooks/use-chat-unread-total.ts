import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { listCommunicationUnreadCounts } from '@mobile/features/communication/services';
import { useAuth } from '@mobile/providers/auth-provider';
import { unreadTotal } from '../utils/unread-total';

const POLL_MS = 30_000;

/** Unread chat messages for the Chats tab badge; refreshes every 30 s while the app is open. */
export function useChatUnreadTotal(enabled: boolean) {
  const { withAuth, session } = useAuth();
  const [total, setTotal] = useState(0);
  const signedIn = Boolean(session.accessToken);

  const refresh = useCallback(() => {
    withAuth((token) => listCommunicationUnreadCounts(token))
      .then((rows) => setTotal(unreadTotal(rows)))
      .catch(() => undefined);
  }, [withAuth]);

  useEffect(() => {
    if (!enabled || !signedIn) {
      setTotal(0);
      return undefined;
    }
    refresh();
    let timer: ReturnType<typeof setInterval> | null = setInterval(refresh, POLL_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refresh();
        if (!timer) timer = setInterval(refresh, POLL_MS);
      } else if (timer) {
        clearInterval(timer);
        timer = null;
      }
    });
    return () => {
      if (timer) clearInterval(timer);
      subscription.remove();
    };
  }, [enabled, refresh, signedIn]);

  return total;
}
