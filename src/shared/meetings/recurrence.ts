/** How a meeting repeats. Dates are stepped in UTC, which is local time in Ghana. */
export const MEETING_RECURRENCES = ['none', 'daily', 'weekdays', 'weekly', 'monthly'] as const;
export type MeetingRecurrence = (typeof MEETING_RECURRENCES)[number];

const DAY_MS = 24 * 60 * 60 * 1000;
/** Safety cap: about ten years of daily occurrences. */
const MAX_STEPS = 3700;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function isMeetingRecurrence(value: unknown): value is MeetingRecurrence {
  return typeof value === 'string' && (MEETING_RECURRENCES as readonly string[]).includes(value);
}

/** `start` moved by whole months, keeping the time; the 31st becomes the month's last day. */
function addMonths(start: Date, months: number) {
  const year = start.getUTCFullYear();
  const month = start.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const result = new Date(start);
  result.setUTCFullYear(year, month, Math.min(start.getUTCDate(), lastDay));
  return result;
}

function isWeekend(date: Date) {
  const day = date.getUTCDay();
  return day === 0 || day === 6;
}

/**
 * Occurrences of a series from `start`, in order. The first is `start` itself (for weekdays,
 * the first weekday on or after it). Stops after `until` (inclusive) or the safety cap.
 */
export function* meetingOccurrences(
  start: Date,
  rule: MeetingRecurrence,
  until: Date | null = null,
): Generator<Date> {
  if (rule === 'none') {
    if (!until || start <= until) yield start;
    return;
  }
  let current = new Date(start);
  for (let step = 0; step < MAX_STEPS; step += 1) {
    if (rule === 'monthly') current = addMonths(start, step);
    else if (step > 0) {
      current = new Date(current.getTime() + (rule === 'weekly' ? 7 : 1) * DAY_MS);
    }
    if (rule === 'weekdays' && isWeekend(current)) continue;
    if (until && current > until) return;
    yield current;
  }
}

/**
 * The occurrence a meeting is on now or next: the first whose planned end plus `graceMs` has
 * not passed. Null when the series is over.
 */
export function currentOccurrence(input: {
  start: Date;
  rule: MeetingRecurrence;
  until: Date | null;
  durationMinutes: number;
  graceMs: number;
  now: Date;
}): Date | null {
  const span = input.durationMinutes * 60_000 + input.graceMs;
  for (const occurrence of meetingOccurrences(input.start, input.rule, input.until)) {
    if (occurrence.getTime() + span >= input.now.getTime()) return occurrence;
  }
  return null;
}

/** The first occurrence strictly after `after`, or null when the series is over. */
export function occurrenceAfter(
  start: Date,
  rule: MeetingRecurrence,
  until: Date | null,
  after: Date,
): Date | null {
  for (const occurrence of meetingOccurrences(start, rule, until)) {
    if (occurrence > after) return occurrence;
  }
  return null;
}

/** Occurrences that start inside [from, to], at most `limit` of them. */
export function occurrencesBetween(
  start: Date,
  rule: MeetingRecurrence,
  until: Date | null,
  range: { from: Date; to: Date },
  limit = 100,
): Date[] {
  const found: Date[] = [];
  for (const occurrence of meetingOccurrences(start, rule, until)) {
    if (occurrence > range.to || found.length >= limit) break;
    if (occurrence >= range.from) found.push(occurrence);
  }
  return found;
}

/** "Every week on Monday", "Every weekday (Monday to Friday)", or null for one-off meetings. */
export function recurrenceLabel(rule: MeetingRecurrence | string, start: Date | null) {
  switch (rule) {
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Every weekday (Monday to Friday)';
    case 'weekly':
      return start ? `Every week on ${WEEKDAYS[start.getUTCDay()]}` : 'Every week';
    case 'monthly':
      return start ? `Every month on day ${start.getUTCDate()}` : 'Every month';
    default:
      return null;
  }
}
