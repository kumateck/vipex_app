import { useCallback, useEffect, useRef, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { useLocalSearchParams } from '@mobile/navigation/router-compat';
import { useAuth } from '@mobile/providers/auth-provider';
import { useCalls } from '@mobile/features/communication/calls';
import { joinMeeting } from '../services/meetings-api';
import type { JoinedMeeting, MeetingJoinResult } from '../types/meeting.types';
import { joinResultText } from '../utils/meeting-format';

/** Same as the web join page: a person in the lobby asks again every 3 seconds. */
const LOBBY_POLL_MS = 3000;

export type MeetingJoinState =
  | { phase: 'joining' }
  | { phase: 'joined'; meeting: JoinedMeeting }
  | { phase: 'waiting' | 'declined' | 'closed'; text: string }
  | { phase: 'busy' | 'left' | 'error'; text: string };

function stateFor(result: MeetingJoinResult): MeetingJoinState {
  if (result.status === 'joined') return { phase: 'joined', meeting: result };
  const text = joinResultText(result);
  if (result.status === 'waiting') return { phase: 'waiting', text };
  if (result.status === 'declined') return { phase: 'declined', text };
  return { phase: 'closed', text };
}

/** Joining a meeting by its code as the signed-in user, including waiting in the lobby. */
export function useMeetingJoin() {
  const { withAuth } = useAuth();
  const { inCall } = useCalls();
  const params = useLocalSearchParams<{ code?: string; title?: string }>();
  const code = typeof params.code === 'string' ? params.code.trim() : '';
  const title = typeof params.title === 'string' && params.title ? params.title : 'Meeting';
  const [state, setState] = useState<MeetingJoinState>({ phase: 'joining' });
  const started = useRef(false);

  const join = useCallback(
    async (askAgain = false) => {
      if (inCall) {
        setState({ phase: 'busy', text: 'Leave your call before joining a meeting.' });
        return;
      }
      setState({ phase: 'joining' });
      try {
        setState(stateFor(await withAuth((token) => joinMeeting(token, code, askAgain))));
      } catch (cause) {
        const text = getMobileErrorMessage(cause, '') || 'Could not join the meeting.';
        setState({ phase: 'error', text });
      }
    },
    [code, inCall, withAuth],
  );

  useEffect(() => {
    if (started.current || !code) return;
    started.current = true;
    void join();
  }, [code, join]);

  // While waiting, ask again until the host decides; errors just wait for the next try.
  const waiting = state.phase === 'waiting';
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(() => {
      void withAuth((token) => joinMeeting(token, code))
        .then((result) => {
          if (result.status !== 'waiting') setState(stateFor(result));
        })
        .catch(() => undefined);
    }, LOBBY_POLL_MS);
    return () => clearInterval(timer);
  }, [code, waiting, withAuth]);

  const leave = useCallback(() => setState({ phase: 'left', text: 'You left the meeting.' }), []);

  return { code, title, state, join, leave };
}
