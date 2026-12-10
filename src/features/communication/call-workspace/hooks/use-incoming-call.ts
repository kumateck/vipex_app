import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useAppDispatch } from '@/hooks/redux';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useListUserOptionsQuery } from '@/features/users/api/users.api';
import {
  communicationApi,
  useAnswerCommunicationCallMutation,
  useDeclineCommunicationCallMutation,
  useListCommunicationCallsQuery,
  useListCommunicationThreadsQuery,
} from '../../api/communication.api';
import { useCommunicationSocket } from '../../hooks/use-communication-socket';
import { useCallWorkspaceStore } from '../store/call-workspace-store';
import { findIncomingOffer, requireMicrophone, ringExpiry } from '../utils/call-offer';

/** The ringing offer for this user plus Answer, Answer with video and Decline, kept in sync over the socket. */
export function useIncomingCall(userId: string) {
  const dispatch = useAppDispatch();
  const active = useCallWorkspaceStore((state) => state.active);
  const open = useCallWorkspaceStore((state) => state.open);
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() => new Set());
  const [pending, setPending] = useState<'answer' | 'decline' | null>(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const calls = useListCommunicationCallsQuery(
    { status: 'ringing' },
    { refetchOnMountOrArgChange: true },
  );
  const { data: threads } = useListCommunicationThreadsQuery({ include: 'conference' });
  const { data: people } = useListUserOptionsQuery();
  const [answerCall] = useAnswerCommunicationCallMutation();
  const [declineCall] = useDeclineCommunicationCallMutation();

  const refreshCalls = useCallback(
    () => dispatch(communicationApi.util.invalidateTags([{ type: 'Communication', id: 'CALLS' }])),
    [dispatch],
  );
  useCommunicationSocket({ onCallCreated: refreshCalls, onCallUpdated: refreshCalls });

  const offer = active
    ? undefined
    : findIncomingOffer(calls.data, { userId, dismissed, now: Math.max(now, Date.now()) });

  // Re-evaluate exactly when the visible offer stops ringing.
  const expiresAt = offer ? ringExpiry(offer.createdAt) : 0;
  useEffect(() => {
    if (!expiresAt) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt]);

  const thread = useMemo(
    () => threads?.find((item) => item.id === offer?.threadId),
    [offer?.threadId, threads],
  );
  const group = Boolean(thread && thread.threadType !== 'direct');
  const caller = people?.find((person) => person.id === offer?.initiatorUserId)?.fullname;
  const name = group ? thread?.title || 'Group call' : caller || 'ViPex colleague';

  const respond = async (accept: boolean, withVideo = false) => {
    if (!offer || pending) return;
    setPending(accept ? 'answer' : 'decline');
    setError('');
    try {
      if (!thread) throw new Error('Conversation is still loading. Try again.');
      if (accept) {
        await requireMicrophone();
        const key = thread.threadType === 'direct' ? crypto.randomUUID() : undefined;
        if (key) await answerCall({ id: offer.id, key }).unwrap();
        open({ callId: offer.id, autoJoin: true, answerKey: key, withVideo });
      } else if (thread.threadType === 'direct') {
        await declineCall({ id: offer.id }).unwrap();
      }
      setDismissed((current) => new Set([...current, offer.id]));
    } catch (failure) {
      const description = getErrorMessage(failure, 'Could not respond to the call.');
      setError(description);
      toast.error(description);
    } finally {
      setPending(null);
    }
  };

  return {
    offer,
    name,
    group,
    video: offer?.callType === 'video',
    pending,
    error,
    answer: () => void respond(true),
    answerWithVideo: () => void respond(true, true),
    decline: () => void respond(false),
  };
}
