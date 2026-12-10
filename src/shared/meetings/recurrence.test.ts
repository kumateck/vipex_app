import { describe, expect, test } from 'bun:test';
import {
  currentOccurrence,
  isMeetingRecurrence,
  meetingOccurrences,
  occurrenceAfter,
  occurrencesBetween,
  recurrenceLabel,
} from './recurrence';

const d = (iso: string) => new Date(iso);
const take = (gen: Generator<Date>, n: number) => {
  const out: string[] = [];
  for (const value of gen) {
    out.push(value.toISOString().slice(0, 10));
    if (out.length === n) break;
  }
  return out;
};

describe('meetingOccurrences', () => {
  test('daily, weekly and weekdays', () => {
    const friday = d('2026-12-04T09:00:00.000Z');
    expect(take(meetingOccurrences(friday, 'daily'), 3)).toEqual([
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(take(meetingOccurrences(friday, 'weekly'), 2)).toEqual(['2026-12-04', '2026-12-11']);
    expect(take(meetingOccurrences(friday, 'weekdays'), 3)).toEqual([
      '2026-12-04',
      '2026-12-07',
      '2026-12-08',
    ]);
  });

  test('monthly keeps the day and clamps short months', () => {
    const jan31 = d('2027-01-31T09:00:00.000Z');
    expect(take(meetingOccurrences(jan31, 'monthly'), 3)).toEqual([
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
    ]);
  });

  test('stops at the end date and yields once for one-off meetings', () => {
    const start = d('2026-12-01T09:00:00.000Z');
    expect(
      take(meetingOccurrences(start, 'daily', d('2026-12-03T23:59:00.000Z')), 10),
    ).toHaveLength(3);
    expect(take(meetingOccurrences(start, 'none'), 5)).toEqual(['2026-12-01']);
  });
});

describe('series position', () => {
  const start = d('2026-12-01T09:00:00.000Z');
  test('current occurrence skips ones that are over', () => {
    const now = d('2026-12-03T12:30:00.000Z');
    const current = currentOccurrence({
      start,
      rule: 'daily',
      until: null,
      durationMinutes: 60,
      graceMs: 2 * 60 * 60 * 1000,
      now,
    });
    expect(current?.toISOString()).toBe('2026-12-04T09:00:00.000Z');
    const during = currentOccurrence({
      start,
      rule: 'daily',
      until: null,
      durationMinutes: 60,
      graceMs: 0,
      now: d('2026-12-03T09:30:00.000Z'),
    });
    expect(during?.toISOString()).toBe('2026-12-03T09:00:00.000Z');
  });

  test('null once the series has ended', () => {
    expect(
      occurrenceAfter(
        start,
        'weekly',
        d('2026-12-08T10:00:00.000Z'),
        d('2026-12-08T09:00:00.000Z'),
      ),
    ).toBeNull();
    expect(occurrenceAfter(start, 'weekly', null, start)?.toISOString()).toBe(
      '2026-12-08T09:00:00.000Z',
    );
  });

  test('occurrences inside a calendar range', () => {
    const found = occurrencesBetween(start, 'weekly', null, {
      from: d('2026-12-05T00:00:00.000Z'),
      to: d('2026-12-31T23:59:59.000Z'),
    });
    expect(found.map((date) => date.toISOString().slice(0, 10))).toEqual([
      '2026-12-08',
      '2026-12-15',
      '2026-12-22',
      '2026-12-29',
    ]);
  });
});

test('labels and validation', () => {
  expect(recurrenceLabel('weekly', d('2026-12-07T09:00:00.000Z'))).toBe('Every week on Monday');
  expect(recurrenceLabel('none', null)).toBeNull();
  expect(isMeetingRecurrence('weekdays')).toBe(true);
  expect(isMeetingRecurrence('yearly')).toBe(false);
});
