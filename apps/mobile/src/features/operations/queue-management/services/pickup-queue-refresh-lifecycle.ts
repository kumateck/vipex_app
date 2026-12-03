import { AppState } from 'react-native';
import { createPickupQueueRefreshScheduler } from '@/shared/shipments/pickup-queue-refresh-scheduler';

export function observePickupQueue(
  refresh: () => unknown,
  connected: boolean,
  subscribe: (listener: () => void) => () => void,
) {
  const scheduler = createPickupQueueRefreshScheduler(refresh);
  const unsubscribe = subscribe(scheduler.request);
  scheduler.request();

  let midnightTimer: ReturnType<typeof setTimeout>;
  const scheduleMidnight = () => {
    const now = new Date();
    const nextDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    midnightTimer = setTimeout(
      () => {
        scheduleMidnight();
        scheduler.request();
      },
      nextDay - now.getTime() + 50,
    );
  };
  scheduleMidnight();
  const fallback = connected
    ? undefined
    : setInterval(() => {
        if (AppState.currentState === 'active') scheduler.request();
      }, 15_000);
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') scheduler.request();
  });

  return () => {
    clearTimeout(midnightTimer);
    clearInterval(fallback);
    appState.remove();
    unsubscribe();
    scheduler.close();
  };
}
