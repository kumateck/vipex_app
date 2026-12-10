import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth-store';
import { useCallWorkspaceStore } from '../../call-workspace';
import {
  loadGuestName,
  loadLobbyKey,
  saveGuestName,
  saveLobbyKey,
} from '../services/meeting-guest-storage';
import {
  useJoinMeetingAsGuestMutation,
  useJoinMeetingAsUserMutation,
} from '../services/meetings.api';
import type { MeetingJoinResult } from '../types/meeting.types';

export type JoinedMeeting = Extract<MeetingJoinResult, { status: 'joined' }>;
export type MeetingJoinPhase =
  | 'ready'
  | 'joining'
  | 'waiting'
  | 'declined'
  | 'not_started'
  | 'ended'
  | 'guests_not_allowed'
  | 'joined'
  | 'in_call'
  | 'left'
  | 'error';

const LOBBY_POLL_MS = 3000;

/** Join flow for /meet/:code: signed-in or guest, lobby waiting, and fresh tokens on reconnect. */
export function useMeetingJoin(code: string, inviteToken: string | null) {
  const isSignedIn = useAuthStore((state) => state.isAuthenticated && Boolean(state.user));
  const userName = useAuthStore((state) => state.user?.fullname ?? '');
  const [joinAsUser] = useJoinMeetingAsUserMutation();
  const [joinAsGuest] = useJoinMeetingAsGuestMutation();
  const [phase, setPhase] = useState<MeetingJoinPhase>('ready');
  const [name, setName] = useState(loadGuestName);
  const [opensAt, setOpensAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState<JoinedMeeting | null>(null);
  const freshToken = useRef<JoinedMeeting['livekit'] | null>(null);
  const navigate = useNavigate();

  const request = useCallback(
    async (askAgain = false) => {
      if (isSignedIn) return joinAsUser({ code, askAgain }).unwrap();
      const result = await joinAsGuest({
        code,
        name,
        inviteToken,
        requestKey: loadLobbyKey(code),
        askAgain,
      }).unwrap();
      if (result.status === 'waiting') saveLobbyKey(code, result.requestKey);
      return result;
    },
    [code, inviteToken, isSignedIn, joinAsGuest, joinAsUser, name],
  );

  const apply = useCallback(
    (result: MeetingJoinResult) => {
      setOpensAt(result.status === 'not_started' ? result.opensAt : null);
      if (result.status === 'in_call') {
        // A member of the group joins the call itself, from the workspace.
        useCallWorkspaceStore.getState().open({ callId: result.callId, autoJoin: true });
        navigate('/communication/chat');
      }
      if (result.status === 'joined') {
        freshToken.current = result.livekit;
        setJoined(result);
      }
      setPhase(result.status === 'waiting' ? 'waiting' : result.status);
    },
    [navigate],
  );

  const join = useCallback(
    async (askAgain = false) => {
      if (!isSignedIn) saveGuestName(name);
      setError(null);
      setPhase('joining');
      try {
        apply(await request(askAgain));
      } catch (cause) {
        setError(getErrorMessage(cause, '') || 'Could not join the meeting.');
        setPhase('error');
      }
    },
    [apply, isSignedIn, name, request],
  );

  useEffect(() => {
    if (phase !== 'waiting') return;
    const timer = window.setInterval(() => {
      request()
        .then((result) => {
          if (result.status !== 'waiting') apply(result);
        })
        .catch(() => undefined);
    }, LOBBY_POLL_MS);
    return () => window.clearInterval(timer);
  }, [apply, phase, request]);

  /** First connect uses the token from joining; reconnects ask the server again. */
  const getToken = useCallback(async () => {
    const token = freshToken.current;
    freshToken.current = null;
    if (token) return token;
    const result = await request();
    if (result.status !== 'joined') throw new Error('You can no longer join this meeting.');
    return result.livekit;
  }, [request]);

  const leave = useCallback(() => {
    setJoined(null);
    setPhase('left');
  }, []);

  return {
    isSignedIn,
    userName,
    name,
    setName,
    phase,
    opensAt,
    error,
    joined,
    join,
    getToken,
    leave,
  };
}
