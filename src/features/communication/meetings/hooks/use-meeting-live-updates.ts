import { useMemo } from 'react';
import { useAppDispatch } from '@/hooks/redux';
import { api } from '@/services/api';
import { useCommunicationSocket } from '../../hooks/use-communication-socket';
import type { UseCommunicationSocketOptions } from '../../hooks/use-communication-socket';

/**
 * Refreshes meeting lists, details and the host's lobby when the server says they changed,
 * so nothing needs to poll while the socket is connected. Returns whether it is connected.
 */
export function useMeetingLiveUpdates(enabled = true) {
  const dispatch = useAppDispatch();
  const options = useMemo<UseCommunicationSocketOptions>(
    () => ({
      enabled,
      onMeetingUpdated: ({ meetingId }) =>
        dispatch(
          api.util.invalidateTags([
            { type: 'Communication', id: 'MEETINGS' },
            { type: 'Communication', id: `MEETING:${meetingId}` },
          ]),
        ),
      onMeetingLobby: ({ meetingId }) =>
        dispatch(
          api.util.invalidateTags([{ type: 'Communication', id: `MEETING_LOBBY:${meetingId}` }]),
        ),
    }),
    [dispatch, enabled],
  );
  return useCommunicationSocket(options).isConnected;
}
