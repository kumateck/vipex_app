import type { CommunicationCallSession } from '../../api/communication.api';
import { RING_DURATION_MS } from './call-offer';

export type CallPhase =
  | 'loading'
  | 'idle'
  | 'connecting'
  | 'ringing'
  | 'connected'
  | 'ended'
  | 'unavailable';

export const TERMINAL_CALL_STATUSES = new Set(['ended', 'cancelled']);

export function isTerminalCall(call: Pick<CommunicationCallSession, 'status'> | null | undefined) {
  return Boolean(call && TERMINAL_CALL_STATUSES.has(call.status));
}

/** One label-ready phase from the server status and the local media connection. */
export function deriveCallPhase(input: {
  call: Pick<CommunicationCallSession, 'status' | 'initiatorUserId' | 'channelId'> | null;
  loading: boolean;
  currentUserId: string;
  mediaConnected: boolean;
  mediaConnecting: boolean;
  failed: boolean;
}): CallPhase {
  const { call } = input;
  if (!call) return input.loading ? 'loading' : 'unavailable';
  if (isTerminalCall(call)) return 'ended';
  if (input.failed) return 'unavailable';
  if (input.mediaConnecting) return 'connecting';
  if (!input.mediaConnected) return 'idle';
  const waitingForAnswer =
    !call.channelId &&
    (call.status === 'ringing' || call.status === 'pending') &&
    call.initiatorUserId === input.currentUserId;
  return waitingForAnswer ? 'ringing' : 'connected';
}

const PHASE_LABELS: Record<CallPhase, string> = {
  loading: 'Loading call…',
  idle: 'Not joined',
  connecting: 'Connecting…',
  ringing: 'Ringing…',
  connected: 'Connected',
  ended: 'Call ended',
  unavailable: 'Call unavailable',
};

export function callPhaseLabel(phase: CallPhase) {
  return PHASE_LABELS[phase];
}

/** mm:ss, or h:mm:ss after an hour. Null when the call has not started. */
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

export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return (parts[0] ?? '').slice(0, 2).toUpperCase();
  return `${parts[0]?.charAt(0) ?? ''}${parts.at(-1)?.charAt(0) ?? ''}`.toUpperCase();
}

const LIVE_CALL_STATUSES = new Set(['pending', 'ringing', 'active']);

/** A call others can still join: live, and a ring that has not run out. */
export function isJoinableCall(
  call: Pick<CommunicationCallSession, 'status' | 'createdAt' | 'channelId'>,
  now: number,
) {
  if (!LIVE_CALL_STATUSES.has(call.status)) return false;
  if (call.status !== 'ringing' || call.channelId) return true;
  const created = call.createdAt ? Date.parse(call.createdAt) : Number.NaN;
  return Number.isFinite(created) && now < created + RING_DURATION_MS;
}
