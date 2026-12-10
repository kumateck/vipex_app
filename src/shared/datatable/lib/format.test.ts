import { describe, expect, it } from 'bun:test';
import { tableDate, tableDateTime } from './format';

describe('table date formatting', () => {
  it('formats valid dates', () => {
    expect(tableDate('2026-11-28')).toBe('28 Nov 2026');
    expect(tableDateTime(new Date(2026, 10, 12, 14, 5))).toBe('12 Nov 2026, 14:05');
  });

  it('shows a dash for missing or invalid values instead of throwing', () => {
    expect(tableDate(null)).toBe('—');
    expect(tableDateTime(undefined)).toBe('—');
    expect(tableDateTime('not a date')).toBe('—');
  });
});
