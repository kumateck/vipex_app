import { describe, expect, test } from 'bun:test';
import { reportPeriods } from './report-period';

const range = (now: string, label: string) => {
  const period = reportPeriods(new Date(now)).find((item) => item.label === label)!;
  return [period.from, period.to];
};

describe('reportPeriods', () => {
  test('days', () => {
    expect(range('2026-12-22T10:00:00Z', 'Today')).toEqual(['2026-12-22', '2026-12-22']);
    expect(range('2026-03-01T00:00:00Z', 'Yesterday')).toEqual(['2026-02-28', '2026-02-28']);
  });

  test('whole months, across a year end and a leap February', () => {
    expect(range('2026-12-22T10:00:00Z', 'This month')).toEqual(['2026-12-01', '2026-12-31']);
    expect(range('2027-01-31T10:00:00Z', 'Last month')).toEqual(['2026-12-01', '2026-12-31']);
    expect(range('2028-03-31T10:00:00Z', 'Last month')).toEqual(['2028-02-01', '2028-02-29']);
  });
});
