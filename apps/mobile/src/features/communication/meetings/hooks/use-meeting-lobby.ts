import { useCallback, useEffect, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifyError } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';
import { decideMeetingLobby, listMeetingLobby } from '../services/meetings-api';
import type { MeetingLobbyRequest } from '../types/meeting.types';
import { useMeetingEvents } from './use-meeting-events';

/** Only while the live connection is down; lobby changes arrive over it otherwise. */
const LOBBY_POLL_MS = 4000;

/** The host's lobby: who is waiting, and admit or decline. Empty for everyone else. */
export function useMeetingLobby(meetingId: string, isHost: boolean) {
  const { withAuth } = useAuth();
  const [waiting, setWaiting] = useState<MeetingLobbyRequest[]>([]);
  const [deciding, setDeciding] = useState<string | null>(null);
  const enabled = isHost && Boolean(meetingId);

  const load = useCallback(async () => {
    if (!enabled) return;
    const list = await withAuth((token) => listMeetingLobby(token, meetingId)).catch(() => null);
    if (list) setWaiting(list);
  }, [enabled, meetingId, withAuth]);

  const live = useMeetingEvents({ onLobby: (id) => id === meetingId && void load() });

  useEffect(() => {
    void load();
    if (!enabled || live) return undefined;
    const timer = setInterval(() => void load(), LOBBY_POLL_MS);
    return () => clearInterval(timer);
  }, [enabled, live, load]);

  const decide = useCallback(
    async (requestId: string, decision: 'admitted' | 'declined') => {
      setDeciding(requestId);
      try {
        const next = await withAuth((token) =>
          decideMeetingLobby(token, { id: meetingId, requestId, decision }),
        );
        setWaiting(next);
      } catch (cause) {
        notifyError('Lobby', getMobileErrorMessage(cause, '') || 'Could not update the lobby.');
      } finally {
        setDeciding(null);
      }
    },
    [meetingId, withAuth],
  );

  return {
    waiting: enabled ? waiting.filter((item) => item.status === 'waiting') : [],
    deciding,
    decide,
  };
}
