import { describe, expect, it } from 'bun:test';
import { analyticsRangeLabel, resolveAnalyticsDates } from './analytics-dates';

const now = new Date(2026, 11, 10, 9, 30);

describe('analytics dates', () => {
  it('turns preset ranges into report dates ending today', () => {
    expect(resolveAnalyticsDates('today', now)).toEqual({ from: '2026-12-10', to: '2026-12-10' });
    expect(resolveAnalyticsDates('last_7_days', now)).toEqual({
      from: '2026-12-04',
      to: '2026-12-10',
    });
    expect(resolveAnalyticsDates('last_30_days', now)).toEqual({
      from: '2026-11-11',
      to: '2026-12-10',
    });
  });

  it('reads custom ranges and falls back to today', () => {
    expect(resolveAnalyticsDates('2026-12-01:2026-12-05', now)).toEqual({
      from: '2026-12-01',
      to: '2026-12-05',
    });
    expect(resolveAnalyticsDates('2026-12-01', now)).toEqual({
      from: '2026-12-01',
      to: '2026-12-01',
    });
    expect(resolveAnalyticsDates('custom', now)).toEqual({ from: '2026-12-10', to: '2026-12-10' });
  });

  it('labels the range badge', () => {
    expect(analyticsRangeLabel('last_7_days')).toBe('Last 7 days');
    expect(analyticsRangeLabel('2026-12-01:2026-12-05')).toBe('2026-12-01 to 2026-12-05');
    expect(analyticsRangeLabel(undefined)).toBe('Today');
  });
});
