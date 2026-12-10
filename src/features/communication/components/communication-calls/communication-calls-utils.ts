import type { CommunicationCallSession } from '../../api/communication.api';
import { ringExpiry } from '../../call-workspace/utils/call-offer';

export type CallHistoryFilter = 'all' | 'incoming' | 'outgoing' | 'missed';

export const CALL_HISTORY_FILTERS: ReadonlyArray<{ value: CallHistoryFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'incoming', label: 'Incoming' },
  { value: 'outgoing', label: 'Outgoing' },
  { value: 'missed', label: 'Missed' },
];

export type CallOutcome = 'missed' | 'declined' | 'cancelled' | 'completed' | 'ringing' | 'active';

/** What happened to a call, from this user's side. */
export function callOutcome(
  call: Pick<
    CommunicationCallSession,
    'status' | 'channelId' | 'createdAt' | 'startedAt' | 'declinedAt'
  >,
  incoming: boolean,
  now = Date.now(),
): CallOutcome {
  if (call.status === 'active') return 'active';
  if (call.status === 'ringing' || call.status === 'pending')
    return !call.channelId && ringExpiry(call.createdAt) <= now ? 'missed' : 'ringing';
  if (call.status === 'ended')
    return call.startedAt ? 'completed' : incoming ? 'missed' : 'cancelled';
  // Cancelled before anyone joined: declined when the callee said no (recorded since
  // migration 0110); otherwise missed for the callee and unanswered for the caller.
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

export function isUnanswered(outcome: CallOutcome) {
  return outcome === 'missed';
}

/** hh:mm:ss for a finished call with a recorded start and end; null otherwise. */
export function callDurationLabel(startedAt: string | null, endedAt: string | null) {
  if (!startedAt || !endedAt) return null;
  const total = Math.floor((Date.parse(endedAt) - Date.parse(startedAt)) / 1000);
  if (!Number.isFinite(total) || total <= 0) return null;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

/** Time today, weekday this week, otherwise a short date. */
export function callTimeLabel(value: string | null, now = new Date()) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const days = Math.floor(
    (new Date(now.toDateString()).getTime() - new Date(date.toDateString()).getTime()) / 86_400_000,
  );
  if (days <= 0) return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  if (days === 1) return 'Yesterday';
  if (days < 7) return date.toLocaleDateString(undefined, { weekday: 'short' });
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function matchesFilter(filter: CallHistoryFilter, incoming: boolean, outcome: CallOutcome) {
  if (filter === 'incoming') return incoming;
  if (filter === 'outgoing') return !incoming;
  if (filter === 'missed') return incoming && isUnanswered(outcome);
  return true;
}
