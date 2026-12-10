/** Invitees (not the host) may join from this long before the start time. */
export const MEETING_EARLY_JOIN_MS = 10 * 60 * 1000;
/** A meeting nobody ended closes this long after its planned end. */
export const MEETING_GRACE_MS = 2 * 60 * 60 * 1000;

export type MeetingJoinState = {
  status: string;
  startsAt: Date | null;
  durationMinutes: number;
  allowGuests: boolean;
};

export type MeetingJoiner =
  | { kind: 'host' }
  | { kind: 'invitee' }
  | { kind: 'admitted' }
  | { kind: 'colleague' }
  | { kind: 'guest' };

export type MeetingJoinDecision =
  | { outcome: 'join' }
  | { outcome: 'lobby' }
  | { outcome: 'ended' }
  | { outcome: 'not_started'; opensAt: Date }
  | { outcome: 'guests_not_allowed' };

/** Whether a scheduled meeting has passed its planned end plus the grace period. */
export function isMeetingStale(meeting: MeetingJoinState, now: Date): boolean {
  if (!meeting.startsAt || meeting.status === 'live') return false;
  const plannedEnd = meeting.startsAt.getTime() + meeting.durationMinutes * 60_000;
  return now.getTime() > plannedEnd + MEETING_GRACE_MS;
}

/**
 * Who gets into the room. The host always can. Invitees and admitted people join
 * once the meeting opens (10 minutes before a scheduled start). Everyone else asks
 * in the lobby; outside guests only when the meeting allows guests.
 */
export function decideMeetingJoin(
  meeting: MeetingJoinState,
  joiner: MeetingJoiner,
  now: Date,
): MeetingJoinDecision {
  if (meeting.status === 'ended' || meeting.status === 'cancelled') return { outcome: 'ended' };
  if (isMeetingStale(meeting, now)) return { outcome: 'ended' };
  if (joiner.kind === 'host') return { outcome: 'join' };
  if (joiner.kind === 'guest' && !meeting.allowGuests) return { outcome: 'guests_not_allowed' };

  if (meeting.status !== 'live' && meeting.startsAt) {
    const opensAt = new Date(meeting.startsAt.getTime() - MEETING_EARLY_JOIN_MS);
    if (now < opensAt) return { outcome: 'not_started', opensAt };
  }
  if (joiner.kind === 'invitee' || joiner.kind === 'admitted') return { outcome: 'join' };
  return { outcome: 'lobby' };
}
