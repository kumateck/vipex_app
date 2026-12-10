import { BadRequest } from '@/server/utils/http-error';
import {
  currentOccurrence,
  isMeetingRecurrence,
  occurrenceAfter,
  type MeetingRecurrence,
} from '@/shared/meetings/recurrence';
import { isMeetingStale, MEETING_GRACE_MS } from './join-decision';
import { closeMeetingRepo, rescheduleMeetingRepo, type MeetingRow } from './repository';

function ruleOf(row: MeetingRow): MeetingRecurrence {
  return isMeetingRecurrence(row.recurrence) ? row.recurrence : 'none';
}

/** A repeating meeting needs a start time, and its end date cannot be before that start. */
export function assertRecurrence(input: {
  recurrence: MeetingRecurrence;
  recurrenceUntil: Date | null;
  startsAt: Date | null;
}) {
  if (input.recurrence === 'none') return;
  if (!input.startsAt) throw BadRequest('Choose a start time for a repeating meeting');
  if (input.recurrenceUntil && input.recurrenceUntil < input.startsAt) {
    throw BadRequest('The repeat end date must be on or after the first meeting');
  }
}

/**
 * A repeating meeting whose occurrence passed with nobody joining moves on to the occurrence
 * that is now current; when the series is over it ends. Other meetings are returned as is.
 */
export async function rollForwardIfDue(row: MeetingRow, now = new Date()): Promise<MeetingRow> {
  const rule = ruleOf(row);
  if (rule === 'none' || !row.startsAt || row.status !== 'scheduled') return row;
  if (!isMeetingStale(row, now)) return row;
  const next = currentOccurrence({
    start: row.startsAt,
    rule,
    until: row.recurrenceUntil,
    durationMinutes: row.durationMinutes,
    graceMs: MEETING_GRACE_MS,
    now,
  });
  if (!next) {
    await closeMeetingRepo(row.id, 'ended');
    return { ...row, status: 'ended', endedAt: now };
  }
  await rescheduleMeetingRepo(row.id, next);
  return { ...row, startsAt: next, startedAt: null };
}

/**
 * Ending an occurrence of a repeating meeting schedules the next one on the same link.
 * Returns false when the meeting does not repeat or the series is over (then it just ends).
 */
export async function scheduleNextOccurrence(row: MeetingRow, now = new Date()) {
  const rule = ruleOf(row);
  if (rule === 'none' || !row.startsAt) return false;
  const after = new Date(Math.max(now.getTime(), row.startsAt.getTime()));
  const next = occurrenceAfter(row.startsAt, rule, row.recurrenceUntil, after);
  if (!next) return false;
  await rescheduleMeetingRepo(row.id, next);
  return true;
}
