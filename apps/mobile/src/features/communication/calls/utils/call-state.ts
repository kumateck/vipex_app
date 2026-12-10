import type { CallPhase, CallSession } from '../types/call.types';

/** How long an unanswered call rings before it counts as missed. Matches the web app. */
export const RING_DURATION_MS = 45_000;

const TERMINAL_STATUSES = new Set(['ended', 'cancelled']);

export function ringExpiry(createdAt: string | null | undefined) {
  if (!createdAt) return 0;
  const created = Date.parse(createdAt);
  return Number.isFinite(created) ? created + RING_DURATION_MS : 0;
}

export function isTerminalCall(call: Pick<CallSession, 'status'> | null | undefined) {
  return Boolean(call && TERMINAL_STATUSES.has(call.status));
}

/** True when this call is ringing for this user: someone else started it and it has not run out. */
export function isIncomingOffer(
  call: CallSession,
  input: { userId: string; dismissed: ReadonlySet<string>; now: number },
) {
  return (
    call.status === 'ringing' &&
    !call.channelId &&
    !call.answeredAt &&
    Boolean(call.initiatorUserId) &&
    call.initiatorUserId !== input.userId &&
    !input.dismissed.has(call.id) &&
    ringExpiry(call.createdAt) > input.now
  );
}

export function findIncomingOffer(
  calls: ReadonlyArray<CallSession>,
  input: { userId: string; dismissed: ReadonlySet<string>; now: number },
) {
  return calls.find((call) => isIncomingOffer(call, input));
}

/** The phase the call screen shows, from the server status and the media connection. */
export function callPhase(input: {
  call: Pick<CallSession, 'status' | 'initiatorUserId' | 'channelId'>;
  currentUserId: string;
  mediaConnected: boolean;
}): CallPhase {
  const { call } = input;
  if (isTerminalCall(call)) return 'ended';
  if (!input.mediaConnected) return 'connecting';
  const waiting =
    !call.channelId &&
    (call.status === 'ringing' || call.status === 'pending') &&
    call.initiatorUserId === input.currentUserId;
  return waiting ? 'ringing' : 'connected';
}

const PHASE_LABELS: Record<CallPhase, string> = {
  connecting: 'Connecting…',
  ringing: 'Ringing…',
  connected: 'Connected',
  ended: 'Call ended',
};

export function callPhaseLabel(phase: CallPhase) {
  return PHASE_LABELS[phase];
}

/** "Call declined" when the other person turned it down, otherwise "Call ended". */
export function endedLabel(call: Pick<CallSession, 'declinedAt'>) {
  return call.declinedAt ? 'Call declined' : 'Call ended';
}

/** mm:ss, or h:mm:ss after an hour. Null before the call has started. */
export function elapsedLabel(startedAt: string | null | undefined, now: number) {
  if (!startedAt) return null;
  const start = Date.parse(startedAt);
  if (!Number.isFinite(start)) return null;
  const total = Math.max(0, Math.floor((now - start) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${String(minutes).padStart(2, '0')}:${seconds}`;
}

/**
 * Leaving a direct call, or a call you started that nobody answered yet, ends it for everyone.
 * Returns the status to send, or null when leaving only removes you (a live group call).
 */
export function statusOnLeave(input: {
  call: Pick<CallSession, 'status' | 'initiatorUserId'>;
  isGroup: boolean;
  currentUserId: string;
}): 'ended' | 'cancelled' | null {
  const { call } = input;
  if (isTerminalCall(call)) return null;
  const callerStillRinging =
    call.initiatorUserId === input.currentUserId &&
    (call.status === 'ringing' || call.status === 'pending');
  if (input.isGroup && !callerStillRinging) return null;
  return call.status === 'active' ? 'ended' : 'cancelled';
}

/** Puts an updated call over the one we hold, ignoring updates for other calls. */
export function mergeCall<T extends CallSession>(current: T | null, update: CallSession): T | null {
  if (!current || current.id !== update.id) return current;
  return { ...current, ...update };
}
