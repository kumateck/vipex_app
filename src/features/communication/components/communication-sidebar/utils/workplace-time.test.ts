import { describe, expect, it } from 'bun:test';
import { formatDirectoryTime } from './workplace-time';

const now = new Date(2026, 11, 6, 15, 0);

describe('formatDirectoryTime', () => {
  it('uses Yesterday and short dates like the Dodo directory', () => {
    expect(formatDirectoryTime(new Date(2026, 11, 5, 9, 0).toISOString(), now)).toBe('Yesterday');
    expect(formatDirectoryTime(new Date(2026, 9, 9, 9, 0).toISOString(), now)).toBe('9 Oct');
    expect(formatDirectoryTime(new Date(2025, 9, 9, 9, 0).toISOString(), now)).toBe('9 Oct 2025');
  });

  it('returns null for missing or invalid values', () => {
    expect(formatDirectoryTime(null, now)).toBeNull();
    expect(formatDirectoryTime('nope', now)).toBeNull();
  });

  it('shows a clock time for today', () => {
    expect(formatDirectoryTime(new Date(2026, 11, 6, 9, 5).toISOString(), now)).toMatch(/09|9/);
  });
});
