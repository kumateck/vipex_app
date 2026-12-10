import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@mobile/providers/auth-provider';
import { listCalls } from '../services/call-api';
import type { CallContext, CallSession } from '../types/call.types';
import { isJoinableCall } from '../utils/call-history';
import { useCalls } from '../components/call-provider';

/**
 * The calls of one conversation, kept live from the call socket events, for the call cards.
 * Group conversations can join a call that is still going on.
 */
export function useThreadCalls(context: CallContext) {
  const { withAuth } = useAuth();
  const { subscribe, joinCall, activeCallId } = useCalls();
  const [calls, setCalls] = useState<CallSession[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const { threadId } = context;

  const load = useCallback(() => {
    if (!threadId) return;
    void withAuth((token) => listCalls(token, { threadId }))
      .then(setCalls)
      .catch(() => undefined);
  }, [threadId, withAuth]);

  // Loaded once per conversation; the call socket events keep it current after that.
  useEffect(load, [load]);
  useEffect(
    () =>
      subscribe((call) => {
        if (call.threadId !== threadId) return;
        setCalls((prev) => [...prev.filter((item) => item.id !== call.id), call]);
      }),
    [subscribe, threadId],
  );

  // A ringing call stops being joinable after 45 seconds without any event; notice that.
  const hasLive = calls.some((call) => isJoinableCall(call, now));
  useEffect(() => {
    if (!hasLive) return;
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, [hasLive]);

  const callById = useMemo(() => new Map(calls.map((call) => [call.id, call])), [calls]);
  const canJoin = useCallback(
    (call: CallSession | undefined) =>
      Boolean(context.isGroup && call && call.id !== activeCallId && isJoinableCall(call, now)),
    [activeCallId, context.isGroup, now],
  );
  const join = useCallback(
    (call: CallSession) => void joinCall(call, context),
    [context, joinCall],
  );
  return { callById, canJoin, join, reload: load, now };
}

export type ThreadCalls = ReturnType<typeof useThreadCalls>;
