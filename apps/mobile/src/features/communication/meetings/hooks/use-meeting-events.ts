import { useAuth } from '@mobile/providers/auth-provider';
import { useCommunicationSocket } from '@mobile/features/communication/use-communication-socket';

/**
 * Meeting changes from the live connection: lists and details refresh when the server says a
 * meeting changed, and the host's lobby when someone asks to join. Returns whether it is connected.
 */
export function useMeetingEvents(handlers: {
  onUpdated?: (meetingId: string) => void;
  onLobby?: (meetingId: string) => void;
}) {
  const { session } = useAuth();
  const socket = useCommunicationSocket(session.accessToken, {
    onMeetingUpdated: (payload) => handlers.onUpdated?.(payload.meetingId),
    onMeetingLobby: (payload) => handlers.onLobby?.(payload.meetingId),
  });
  return socket.isConnected;
}
