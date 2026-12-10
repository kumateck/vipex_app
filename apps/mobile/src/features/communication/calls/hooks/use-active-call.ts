import { useCallback, useEffect, useRef, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifyError } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';
import {
  answerCall,
  declineCall,
  getCallToken,
  postCallMessage,
  startCall,
  startConferenceCall,
  updateCallStatus,
} from '../services/call-api';
import { ensureCallPermissions } from '../services/call-permissions';
import type { CallContext, CallSession, CallType } from '../types/call.types';
import { newAnswerKey } from '../utils/answer-key';
import {
  endedLabel,
  isTerminalCall,
  mergeCall,
  ringExpiry,
  statusOnLeave,
} from '../utils/call-state';
import type { CallMedia } from './use-call-media';

type CallSocket = {
  isConnected: boolean;
  joinCall: (callId: string, media?: { isMuted?: boolean; isVideoOff?: boolean }) => boolean;
  leaveCall: (callId: string) => void;
};

export type ActiveCall = { call: CallSession; context: CallContext };

const ENDED_SCREEN_MS = 1800;

/** Starting, answering, declining and leaving calls; one call at a time. */
export function useActiveCall(input: {
  currentUserId: string | null;
  media: CallMedia;
  socket: CallSocket;
  onDismissOffer: (callId: string) => void;
}) {
  const { withAuth } = useAuth();
  const { media, socket, currentUserId, onDismissOffer } = input;
  const [active, setActive] = useState<ActiveCall | null>(null);
  const [endedText, setEndedText] = useState<string | null>(null);
  const activeRef = useRef<ActiveCall | null>(null);
  activeRef.current = active;
  const busy = useRef(false);
  const endedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finish = useCallback(
    (text: string) => {
      void media.release();
      setEndedText(text);
      if (endedTimer.current) clearTimeout(endedTimer.current);
      endedTimer.current = setTimeout(() => {
        endedTimer.current = null;
        setEndedText(null);
        setActive(null);
      }, ENDED_SCREEN_MS);
    },
    [media],
  );

  const enter = useCallback(
    async (call: CallSession, context: CallContext, video: boolean, answerKey?: string) => {
      if (endedTimer.current) clearTimeout(endedTimer.current);
      endedTimer.current = null;
      setEndedText(null);
      setActive({ call, context });
      const access = await withAuth((token) => getCallToken(token, call.id, answerKey));
      // Joining over the socket happens in the effect below, once media is up.
      await media.connect({ url: access.livekitUrl, token: access.token, audio: true, video });
    },
    [media, withAuth],
  );

  /** Runs one call action at a time and turns failures into a message and a clean state. */
  const guarded = useCallback(
    async (title: string, run: () => Promise<void>) => {
      if (busy.current) return;
      busy.current = true;
      try {
        await run();
      } catch (error) {
        notifyError(title, getMobileErrorMessage(error, '') || 'Please try again.');
        const current = activeRef.current;
        if (current) {
          socket.leaveCall(current.call.id);
          // Don't leave the other side ringing or waiting for a call this phone can't join.
          const status = currentUserId
            ? statusOnLeave({
                call: current.call,
                isGroup: current.context.isGroup,
                currentUserId,
              })
            : null;
          if (status)
            await withAuth((token) => updateCallStatus(token, current.call.id, status)).catch(
              () => undefined,
            );
        }
        await media.release();
        setActive(null);
      } finally {
        busy.current = false;
      }
    },
    [currentUserId, media, socket, withAuth],
  );

  const start = useCallback(
    (context: CallContext, callType: CallType) =>
      guarded('Call failed', async () => {
        if (activeRef.current) throw new Error('Leave your current call before starting another.');
        const video = callType === 'video';
        const access = await ensureCallPermissions(video);
        if (!access.microphone) throw new Error('Allow the microphone to make calls.');
        const call = await withAuth((token) =>
          startCall(token, { threadId: context.threadId, callType }),
        );
        await enter(call, context, video && access.camera);
        const scope = context.isGroup ? 'group' : 'direct';
        await withAuth((token) => postCallMessage(token, call, scope)).catch(() => undefined);
      }),
    [enter, guarded, withAuth],
  );

  /** Rings the chosen colleagues together; the call has no chat card. */
  const startConference = useCallback(
    (userIds: string[], callType: CallType) =>
      guarded('Call failed', async () => {
        if (activeRef.current) throw new Error('Leave your current call before starting another.');
        const video = callType === 'video';
        const access = await ensureCallPermissions(video);
        if (!access.microphone) throw new Error('Allow the microphone to make calls.');
        const call = await withAuth((token) => startConferenceCall(token, { userIds, callType }));
        const context = { threadId: call.threadId ?? '', title: 'Conference call', isGroup: true };
        await enter(call, context, video && access.camera);
      }),
    [enter, guarded, withAuth],
  );

  const answer = useCallback(
    (call: CallSession, context: CallContext, video: boolean) =>
      guarded('Could not answer', async () => {
        const access = await ensureCallPermissions(video);
        if (!access.microphone) throw new Error('Allow the microphone to answer calls.');
        onDismissOffer(call.id);
        let answered = call;
        let key: string | undefined;
        if (!context.isGroup) {
          key = newAnswerKey();
          const claimKey = key;
          answered = await withAuth((token) => answerCall(token, call.id, claimKey));
        }
        await enter(answered, context, video && access.camera, key);
      }),
    [enter, guarded, onDismissOffer, withAuth],
  );

  /** Joins a group call that is already going on; group calls need no answer claim. */
  const join = useCallback(
    (call: CallSession, context: CallContext) =>
      guarded('Could not join', async () => {
        if (activeRef.current) throw new Error('Leave your current call before joining another.');
        const access = await ensureCallPermissions(false);
        if (!access.microphone) throw new Error('Allow the microphone to join calls.');
        onDismissOffer(call.id);
        await enter(call, context, false);
      }),
    [enter, guarded, onDismissOffer],
  );

  const decline = useCallback(
    async (call: CallSession, isGroup: boolean) => {
      onDismissOffer(call.id);
      if (isGroup) return;
      await withAuth((token) => declineCall(token, call.id)).catch(() => undefined);
    },
    [onDismissOffer, withAuth],
  );

  const leave = useCallback(async () => {
    const current = activeRef.current;
    // Already ending: the ended screen is showing.
    if (!current || !currentUserId || endedTimer.current) return;
    const status = statusOnLeave({
      call: current.call,
      isGroup: current.context.isGroup,
      currentUserId,
    });
    socket.leaveCall(current.call.id);
    if (status) {
      await withAuth((token) => updateCallStatus(token, current.call.id, status)).catch(
        () => undefined,
      );
    }
    finish('Call ended');
  }, [currentUserId, finish, socket, withAuth]);

  const onCallUpdated = useCallback(
    (update: CallSession) => {
      const current = activeRef.current;
      if (!current || current.call.id !== update.id || endedText) return;
      const call = mergeCall(current.call, update) ?? current.call;
      setActive({ ...current, call });
      if (isTerminalCall(call)) finish(endedLabel(call));
    },
    [endedText, finish],
  );

  // An unanswered call stops ringing for the caller after the ring window, like a missed call.
  const ringingAsCaller =
    active?.call.status === 'ringing' && active.call.initiatorUserId === currentUserId;
  const createdAt = active?.call.createdAt ?? null;
  useEffect(() => {
    if (!ringingAsCaller || endedText) return;
    const wait = Math.max(0, ringExpiry(createdAt) - Date.now());
    const timer = setTimeout(() => void leave(), wait);
    return () => clearTimeout(timer);
  }, [createdAt, endedText, leave, ringingAsCaller]);

  useEffect(
    () => () => {
      if (endedTimer.current) clearTimeout(endedTimer.current);
    },
    [],
  );

  // The server drops you from a call when the socket closes; join again once it is back.
  const callId = active?.call.id ?? null;
  useEffect(() => {
    if (!callId || !socket.isConnected || !media.connected || endedText) return;
    socket.joinCall(callId, { isMuted: media.isMuted, isVideoOff: media.isVideoOff });
    // Only on reconnect; media changes are sent separately.
  }, [callId, socket.isConnected, media.connected]);

  return { active, endedText, start, startConference, answer, join, decline, leave, onCallUpdated };
}
