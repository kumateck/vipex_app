export type CommunicationCallStatus = 'pending' | 'ringing' | 'active' | 'ended' | 'cancelled';

const ALLOWED_NEXT_STATUSES: Readonly<
  Record<CommunicationCallStatus, ReadonlyArray<CommunicationCallStatus>>
> = Object.freeze({
  pending: ['ringing', 'active', 'ended', 'cancelled'],
  ringing: ['active', 'ended', 'cancelled'],
  active: ['ended', 'cancelled'],
  ended: [],
  cancelled: [],
});

export const CALL_RING_DURATION_MS = 45_000;

export function isExpiredCallOffer(
  call: { status: string; createdAt: string | null; channelId: string | null },
  now = Date.now(),
) {
  if (call.channelId || call.status !== 'ringing') return false;
  const createdAt = call.createdAt ? Date.parse(call.createdAt) : Number.NaN;
  return !Number.isFinite(createdAt) || now >= createdAt + CALL_RING_DURATION_MS;
}

export function shouldActivateCallOnJoin(
  call: {
    status: string;
    createdAt: string | null;
    channelId: string | null;
    initiatorUserId: string | null;
  },
  joiningUserId: string,
  now = Date.now(),
) {
  return (
    (call.status === 'pending' || call.status === 'ringing') &&
    !isExpiredCallOffer(call, now) &&
    (Boolean(call.channelId) || joiningUserId !== call.initiatorUserId)
  );
}

export function normalizeCommunicationCallStatus(value: string): CommunicationCallStatus | null {
  if (value === 'pending') return 'pending';
  if (value === 'ringing') return 'ringing';
  if (value === 'active') return 'active';
  if (value === 'ended') return 'ended';
  if (value === 'cancelled') return 'cancelled';
  return null;
}

export function canTransitionCommunicationCallStatus(
  fromStatus: string,
  toStatus: CommunicationCallStatus,
): boolean {
  if (fromStatus === toStatus) return true;
  const normalizedFrom = normalizeCommunicationCallStatus(fromStatus);
  if (!normalizedFrom) return false;
  return ALLOWED_NEXT_STATUSES[normalizedFrom].includes(toStatus);
}
