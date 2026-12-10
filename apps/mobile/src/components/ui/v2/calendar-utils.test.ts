import { describe, expect, test } from 'bun:test';
import {
  formatDateKey,
  isWithin,
  monthGrid,
  parseDateKey,
  shiftMonth,
  todayKey,
} from './calendar-utils';

describe('calendar utils', () => {
  test('parses valid keys and rejects impossible days', () => {
    expect(parseDateKey('2026-12-07')).toEqual({ year: 2026, monthIndex: 11, day: 7 });
    expect(parseDateKey('2026-02-30')).toBeNull();
    expect(parseDateKey('7/12/2026')).toBeNull();
  });

  test('lays a month out in Monday-first weeks', () => {
    const weeks = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(weeks[0]).toEqual([
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });

  test('moves across years', () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, monthIndex: 0 });
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, monthIndex: 11 });
  });

  test('checks bounds and formats', () => {
    expect(isWithin('2026-12-07', null, '2026-12-07')).toBe(true);
    expect(isWithin('2026-12-08', null, '2026-12-07')).toBe(false);
    expect(formatDateKey('2026-12-07')).toBe('Mon 7 Dec 2026');
    expect(todayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
