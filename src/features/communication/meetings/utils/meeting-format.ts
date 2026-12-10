import { recurrenceLabel } from '@/shared/meetings/recurrence';
import type { Meeting } from '../types/meeting.types';

/** The shareable link; guests with a personal invite get `?invite=`. */
export function meetingLink(origin: string, joinCode: string, inviteToken?: string | null) {
  const url = new URL(`/meet/${encodeURIComponent(joinCode)}`, origin);
  if (inviteToken) url.searchParams.set('invite', inviteToken);
  return url.toString();
}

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

/** "Starts now" for instant meetings, otherwise the local date and time range. */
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

/** "Next: Mon 8 Dec, 10:00 – 11:00 · Every week on Monday" for a series; plain time otherwise. */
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

export function isMeetingOpen(status: string) {
  return status === 'scheduled' || status === 'live';
}

/** Splits "Ama <ama@x.com>, Kofi" style text into guests; blank parts are dropped. */
export function parseGuestList(text: string) {
  return text
    .split(/[\n,;]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = /^(.*?)\s*<([^>]+)>$/.exec(part);
      if (match) return { name: match[1]!.trim() || match[2]!.trim(), email: match[2]!.trim() };
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(part))
        return { name: part.split('@')[0]!, email: part };
      return { name: part.slice(0, 120), email: null };
    });
}
