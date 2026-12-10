import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { notifyError } from '@mobile/lib/notify';
import { sessionUserId } from '@mobile/lib/session-user';
import { useAuth } from '@mobile/providers/auth-provider';
import { useCommunicationSocket } from '@mobile/features/communication/use-communication-socket';
import { listRingingCalls } from '../services/call-api';
import type { CallParticipant, CallSession } from '../types/call.types';
import { useActiveCall } from './use-active-call';
import { useCallMedia } from './use-call-media';
import { useCallNotifications } from './use-call-notifications';
import { useIncomingCall } from './use-incoming-call';

/** Everything the call screens need: one socket, one LiveKit room, one call at a time. */
export function useCallController() {
  const { session, withAuth } = useAuth();
  const currentUserId = sessionUserId(session.user);
  const media = useCallMedia();
  const [participants, setParticipants] = useState<CallParticipant[]>([]);
  const [minimized, setMinimized] = useState(false);
  const [inCall, setInCall] = useState(false);
  // Socket events reach hooks created after the socket, so they go through a ref.
  const targets = useRef({
    onCall: (_call: CallSession) => undefined as void,
    onCallUpdated: (_call: CallSession) => undefined as void,
    callId: null as string | null,
  });
  // Screens that show calls (chat call cards, call history) follow the same socket events.
  const listeners = useRef(new Set<(call: CallSession) => void>());
  const notify = (call: CallSession) => {
    for (const listener of listeners.current) listener(call);
  };
  const subscribe = useCallback((listener: (call: CallSession) => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);
  const socket = useCommunicationSocket(session.accessToken, {
    onCallCreated: (call) => {
      targets.current.onCall(call);
      notify(call);
    },
    onCallUpdated: (call) => {
      targets.current.onCall(call);
      targets.current.onCallUpdated(call);
      notify(call);
    },
    onCallParticipantsUpdated: (payload) => {
      if (payload.callId === targets.current.callId) setParticipants(payload.participants);
    },
  });
  const incoming = useIncomingCall({ currentUserId, busy: inCall });
  const calls = useActiveCall({
    currentUserId,
    media,
    socket,
    onDismissOffer: incoming.dismiss,
  });
  targets.current.onCall = incoming.onCall;
  targets.current.onCallUpdated = calls.onCallUpdated;
  targets.current.callId = calls.active?.call.id ?? null;
  const hasActive = Boolean(calls.active);
  useEffect(() => setInCall(hasActive), [hasActive]);

  // Calls that started while the socket was down, and on return to the app.
  const refreshRinging = useCallback(() => {
    if (!session.accessToken) return;
    void withAuth((token) => listRingingCalls(token))
      .then(incoming.replaceRinging)
      .catch(() => undefined);
  }, [incoming.replaceRinging, session.accessToken, withAuth]);
  useEffect(() => {
    if (socket.isConnected) refreshRinging();
  }, [refreshRinging, socket.isConnected]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshRinging();
    });
    return () => sub.remove();
  }, [refreshRinging]);

  useCallNotifications({
    incoming: hasActive ? null : incoming.incoming,
    active: calls.active,
    ended: Boolean(calls.endedText),
    answer: (offer, video) => {
      if (offer.context) void calls.answer(offer.call, offer.context, video);
    },
    dismissOffer: incoming.dismiss,
    leave: () => void calls.leave(),
  });

  const callId = calls.active?.call.id ?? null;
  useEffect(() => {
    setParticipants([]);
    setMinimized(false);
  }, [callId]);

  const toggleMute = useCallback(async () => {
    try {
      const muted = await media.toggleMute();
      if (callId && muted !== null) socket.setCallMediaState(callId, { isMuted: muted });
    } catch {
      notifyError('Microphone', 'Could not change the microphone.');
    }
  }, [callId, media, socket]);

  const toggleCamera = useCallback(async () => {
    try {
      const off = await media.toggleCamera();
      if (callId && off !== null) socket.setCallMediaState(callId, { isVideoOff: off });
    } catch {
      notifyError('Camera', 'Could not change the camera. Check the camera permission.');
    }
  }, [callId, media, socket]);

  const toggleSpeaker = useCallback(async () => {
    await media.toggleSpeaker().catch(() => notifyError('Speaker', 'Could not change audio.'));
  }, [media]);

  return {
    currentUserId,
    incoming: hasActive ? null : incoming.incoming,
    active: calls.active,
    endedText: calls.endedText,
    participants,
    media,
    minimized,
    setMinimized,
    start: calls.start,
    startConference: calls.startConference,
    answer: calls.answer,
    join: calls.join,
    subscribe,
    decline: calls.decline,
    leave: calls.leave,
    toggleMute,
    toggleCamera,
    toggleSpeaker,
  };
}

export type CallController = ReturnType<typeof useCallController>;
