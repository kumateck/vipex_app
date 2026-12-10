import type { CallSession } from '../types/call.types';
import { ringExpiry } from './call-state';

export type CallHistoryFilter = 'all' | 'incoming' | 'outgoing' | 'missed';

export const CALL_HISTORY_FILTERS: ReadonlyArray<{ value: CallHistoryFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'incoming', label: 'Incoming' },
  { value: 'outgoing', label: 'Outgoing' },
  { value: 'missed', label: 'Missed' },
];

export type CallOutcome = 'missed' | 'declined' | 'cancelled' | 'completed' | 'ringing' | 'active';

type OutcomeFields = Pick<
  CallSession,
  'status' | 'channelId' | 'createdAt' | 'startedAt' | 'declinedAt'
>;

/** What happened to a call from this user's side. Same rules as the web call history. */
export function callOutcome(call: OutcomeFields, incoming: boolean, now: number): CallOutcome {
  if (call.status === 'active') return 'active';
  if (call.status === 'ringing' || call.status === 'pending')
    return !call.channelId && ringExpiry(call.createdAt) <= now ? 'missed' : 'ringing';
  if (call.status === 'ended')
    return call.startedAt ? 'completed' : incoming ? 'missed' : 'cancelled';
  // Cancelled before anyone joined: declined when the callee said no, otherwise missed for the
  // callee and not answered for the caller.
  if (call.startedAt) return 'completed';
  if (call.declinedAt) return 'declined';
  return incoming ? 'missed' : 'cancelled';
}

const OUTCOME_LABELS: Record<CallOutcome, string> = {
  missed: 'Missed',
  declined: 'Declined',
  cancelled: 'Cancelled',
  completed: 'Completed',
  ringing: 'Ringing',
  active: 'In progress',
};

export function callOutcomeLabel(outcome: CallOutcome, incoming: boolean) {
  if (outcome === 'cancelled' && !incoming) return 'Not answered';
  return OUTCOME_LABELS[outcome];
}

/** hh:mm:ss for a finished call with a recorded start and end; null otherwise. */
export function callDurationLabel(startedAt: string | null, endedAt: string | null) {
  if (!startedAt || !endedAt) return null;
  const total = Math.floor((Date.parse(endedAt) - Date.parse(startedAt)) / 1000);
  if (!Number.isFinite(total) || total <= 0) return null;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

export function matchesFilter(filter: CallHistoryFilter, incoming: boolean, outcome: CallOutcome) {
  if (filter === 'incoming') return incoming;
  if (filter === 'outgoing') return !incoming;
  if (filter === 'missed') return incoming && outcome === 'missed';
  return true;
}

const LIVE_STATUSES = new Set(['pending', 'ringing', 'active']);

/** A call others can still join: live, and a ring that has not run out. */
export function isJoinableCall(
  call: Pick<CallSession, 'status' | 'createdAt' | 'channelId'>,
  now: number,
) {
  if (!LIVE_STATUSES.has(call.status)) return false;
  if (call.status !== 'ringing' || call.channelId) return true;
  return now < ringExpiry(call.createdAt);
}

/** The call a chat call card is about. */
export function callIdOfMessage(metadata: unknown) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return null;
  const record = metadata as Record<string, unknown>;
  const id = record.callId ?? record.sessionId;
  return typeof id === 'string' && id.trim() ? id : null;
}

/** "Ended", "Cancelled"… for a call card status word. */
export function statusWord(status: string) {
  const clean = status.replace(/[_-]+/g, ' ').trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase() : 'Call';
}
