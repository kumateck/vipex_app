import { usePushHandlers } from '../hooks/use-push-handlers';
import { usePushRegistration } from '../hooks/use-push-registration';

/** Mounts push registration and notification handling; renders nothing. */
export function PushNotifications() {
  usePushRegistration();
  usePushHandlers();
  return null;
}
