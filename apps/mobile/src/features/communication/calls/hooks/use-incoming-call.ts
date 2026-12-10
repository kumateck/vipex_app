import { useCallback, useEffect, useMemo, useState } from 'react';
import { Vibration } from 'react-native';
import { useAuth } from '@mobile/providers/auth-provider';
import { loadCallContext } from '../services/call-api';
import type { CallContext, CallSession } from '../types/call.types';
import { callContextFor } from '../utils/call-context';
import { findIncomingOffer, isTerminalCall } from '../utils/call-state';

const RING_PATTERN = [0, 900, 1400];

export type IncomingCall = {
  call: CallSession;
  context: (CallContext & { callerName: string }) | null;
};

/** Replaces a call we know by id, adds a new one, and drops finished calls. */
function upsert(calls: CallSession[], next: CallSession) {
  const rest = calls.filter((item) => item.id !== next.id);
  return isTerminalCall(next) ? rest : [...rest, next];
}

/**
 * The call ringing for this user, from the live socket and a ringing-calls check on connect.
 * Vibrates while it rings and stops after the 45 second ring window.
 */
export function useIncomingCall(input: { currentUserId: string | null; busy: boolean }) {
  const { withAuth } = useAuth();
  const [calls, setCalls] = useState<CallSession[]>([]);
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() => new Set());
  const [now, setNow] = useState(() => Date.now());
  const [context, setContext] = useState<IncomingCall['context']>(null);

  const offer = useMemo(
    () =>
      input.currentUserId && !input.busy
        ? findIncomingOffer(calls, { userId: input.currentUserId, dismissed, now })
        : undefined,
    [calls, dismissed, input.busy, input.currentUserId, now],
  );

  const onCall = useCallback((call: CallSession) => setCalls((prev) => upsert(prev, call)), []);
  const replaceRinging = useCallback((list: CallSession[]) => setCalls(list), []);
  const dismiss = useCallback((callId: string) => {
    setDismissed((prev) => new Set(prev).add(callId));
  }, []);

  // A clock only while something could be ringing, so expiry is noticed without a server event.
  const hasCandidates = calls.length > 0;
  useEffect(() => {
    if (!hasCandidates) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasCandidates]);

  const offerId = offer?.id ?? null;
  useEffect(() => {
    if (!offerId) return;
    Vibration.vibrate(RING_PATTERN, true);
    return () => Vibration.cancel();
  }, [offerId]);

  useEffect(() => {
    setContext(null);
    if (!offer) return;
    let alive = true;
    void withAuth((token) => loadCallContext(token, offer))
      .then((next) => alive && setContext(next))
      // Without the lists the call still rings; it is named after nobody and treated as direct.
      .catch(() => alive && setContext(callContextFor(offer, [], new Map())));
    return () => {
      alive = false;
    };
    // Load names once per offer, not on every status tick.
  }, [offerId, withAuth]);

  const incoming: IncomingCall | null = offer ? { call: offer, context } : null;
  return { incoming, onCall, replaceRinging, dismiss };
}
