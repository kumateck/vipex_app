import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useDecideMeetingLobbyMutation, useListMeetingLobbyQuery } from '../services/meetings.api';
import { useMeetingLiveUpdates } from './use-meeting-live-updates';

/** Only while the live connection is down; lobby changes arrive over the socket. */
const LOBBY_POLL_MS = 4000;

/** The host's view of the lobby: who is waiting, and admit or decline. */
export function useMeetingLobby(meetingId: string, isHost: boolean) {
  const live = useMeetingLiveUpdates(isHost && Boolean(meetingId));
  const { data: waiting = [] } = useListMeetingLobbyQuery(
    { id: meetingId },
    { skip: !isHost || !meetingId, pollingInterval: live ? 0 : LOBBY_POLL_MS },
  );
  const [decideRequest, { isLoading: deciding }] = useDecideMeetingLobbyMutation();

  const decide = async (requestId: string, decision: 'admitted' | 'declined') => {
    try {
      await decideRequest({ id: meetingId, requestId, decision }).unwrap();
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Could not update the lobby.');
    }
  };

  return { waiting: isHost ? waiting : [], deciding, decide };
}
