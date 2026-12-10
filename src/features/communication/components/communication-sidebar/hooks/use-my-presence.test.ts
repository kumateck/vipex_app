import { describe, expect, it } from 'bun:test';
import { toMyPresenceStatus } from './use-my-presence';

describe('toMyPresenceStatus', () => {
  it('keeps the four known statuses', () => {
    for (const status of ['online', 'away', 'busy', 'offline']) {
      expect(toMyPresenceStatus(status)).toBe(status as never);
    }
  });

  it('falls back to online for missing or unknown values', () => {
    expect(toMyPresenceStatus(undefined)).toBe('online');
    expect(toMyPresenceStatus('invisible')).toBe('online');
  });
});
