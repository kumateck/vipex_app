import { recurrenceLabel } from '@/shared/meetings/recurrence';
import type { StatusTone } from '@mobile/components/ui/v2';
import type { Meeting, MeetingJoinResult } from '../types/meeting.types';

/** Same words as the web app. */
export function meetingStatusLabel(status: string) {
  switch (status) {
    case 'live':
      return 'In progress';
    case 'scheduled':
      return 'Scheduled';
    case 'ended':
      return 'Ended';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

export function meetingStatusTone(status: string): StatusTone {
  if (status === 'live') return 'success';
  if (status === 'scheduled') return 'info';
  if (status === 'cancelled') return 'danger';
  return 'neutral';
}

export function isMeetingOpen(status: string) {
  return status === 'scheduled' || status === 'live';
}

/** "Instant meeting", or the local day and time range. */
export function meetingWhen(
  meeting: Pick<Meeting, 'startsAt' | 'durationMinutes'>,
  locale?: string,
): string {
  if (!meeting.startsAt) return 'Instant meeting';
  const start = new Date(meeting.startsAt);
  const end = new Date(start.getTime() + meeting.durationMinutes * 60_000);
  const day = start.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const time = (value: Date) =>
    value.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  return `${day}, ${time(start)} – ${time(end)}`;
}

/** "Next: Mon, 7 Dec, 10:00 – 11:00 · Every week on Monday" for a series; the time otherwise. */
export function meetingWhenWithRepeat(
  meeting: Pick<Meeting, 'startsAt' | 'durationMinutes' | 'recurrence'>,
  locale?: string,
) {
  const when = meetingWhen(meeting, locale);
  const repeats = recurrenceLabel(
    meeting.recurrence ?? 'none',
    meeting.startsAt ? new Date(meeting.startsAt) : null,
  );
  return repeats ? `Next: ${when} · ${repeats}` : when;
}

/** The repeat rule alone, or null for a one-off meeting. */
export function meetingRepeatText(meeting: Pick<Meeting, 'startsAt' | 'recurrence'>) {
  return recurrenceLabel(
    meeting.recurrence ?? 'none',
    meeting.startsAt ? new Date(meeting.startsAt) : null,
  );
}

// Same pattern as the server (codes.ts).
const CODE = /^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/;

/** The join code from a typed code or a pasted `/meet/<code>` link; null when there is none. */
export function joinCodeFrom(input: string) {
  const text = input.trim().toLowerCase();
  const fromLink = /\/meet\/([a-z0-9-]+)/.exec(text)?.[1];
  const code = fromLink ?? text;
  return CODE.test(code) ? code : null;
}

/** What the join screen says for a result that is not "joined". */
export function joinResultText(result: MeetingJoinResult, locale?: string): string {
  switch (result.status) {
    case 'waiting':
      return 'Waiting for the host to let you in…';
    case 'declined':
      return 'The host did not let you in.';
    case 'ended':
      return 'This meeting has ended.';
    case 'guests_not_allowed':
      return 'This meeting is for invited people and colleagues only.';
    case 'in_call':
      return 'This link is for a call in one of your groups. Join it from the group chat.';
    case 'not_started': {
      const opens = new Date(result.opensAt);
      const day = opens.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
      const time = opens.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
      return `You can join from ${day}, ${time}.`;
    }
    default:
      return '';
  }
}
