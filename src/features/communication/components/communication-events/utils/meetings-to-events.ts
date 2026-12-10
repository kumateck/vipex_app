import type { Meeting } from '../../../meetings/types/meeting.types';
import { occurrencesBetween } from '@/shared/meetings/recurrence';
import type { CommunicationEventItem } from '../types/communication-events.types';

/** Without a calendar range, a repeating meeting shows its next 90 days. */
const DEFAULT_SPAN_MS = 90 * 24 * 60 * 60 * 1000;

type Range = { fromIso?: string; toIso?: string };

function inRange(startsAt: Date, { fromIso, toIso }: Range) {
  if (fromIso && startsAt < new Date(fromIso)) return false;
  if (toIso && startsAt > new Date(toIso)) return false;
  return true;
}

/** Start dates to show: one for a one-off meeting, each occurrence in range for a series. */
function startDates(meeting: Meeting, range: Range): Date[] {
  const start = new Date(meeting.startsAt ?? '');
  if (Number.isNaN(start.getTime())) return [];
  const rule = meeting.recurrence ?? 'none';
  if (rule === 'none' || meeting.status === 'ended') return inRange(start, range) ? [start] : [];
  const from = range.fromIso ? new Date(range.fromIso) : start;
  const to = range.toIso ? new Date(range.toIso) : new Date(from.getTime() + DEFAULT_SPAN_MS);
  const until = meeting.recurrenceUntil ? new Date(meeting.recurrenceUntil) : null;
  return occurrencesBetween(start, rule, until, { from, to });
}

/**
 * Scheduled ViPex meetings shown on the Events calendar; instant meetings have no date. A
 * repeating meeting shows every occurrence in the range, all opening the same link.
 */
export function meetingsToEventItems(
  meetings: Meeting[],
  range: Range,
  nowTs: number,
): CommunicationEventItem[] {
  const items: CommunicationEventItem[] = [];
  for (const meeting of meetings) {
    if (!meeting.startsAt || meeting.status === 'cancelled') continue;
    for (const startsAtDate of startDates(meeting, range)) {
      const first = startsAtDate.getTime() === new Date(meeting.startsAt).getTime();
      items.push({
        messageId: first
          ? `meeting:${meeting.id}`
          : `meeting:${meeting.id}:${startsAtDate.toISOString()}`,
        meetingId: meeting.id,
        threadId: '',
        threadTitle: null,
        threadType: 'meeting',
        senderUserId: meeting.hostUserId,
        body: meeting.description,
        title: meeting.title,
        link: `/meet/${meeting.joinCode}`,
        startsAt: startsAtDate.toISOString(),
        metadataJson: null,
        createdAt: meeting.createdAt,
        startsAtDate,
        inferredType: meeting.callType === 'audio' ? 'audio' : 'video',
        status:
          (first && meeting.status === 'ended') || startsAtDate.getTime() < nowTs
            ? 'completed'
            : 'scheduled',
        senderName: meeting.hostName,
        participantUserIds: [meeting.hostUserId],
        participants: [meeting.hostName],
        reminderMinutes: 0,
      });
    }
  }
  return items;
}
