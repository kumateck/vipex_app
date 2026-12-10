import { describe, expect, it } from 'bun:test';
import { unreadTotal } from './unread-total';

const row = (unreadCount: number) => ({
  threadId: 't',
  unreadCount,
  mentionCount: 0,
  lastReadAt: null,
  lastMessageAt: null,
});

describe('unreadTotal', () => {
  it('adds unread counts and ignores negatives', () => {
    expect(unreadTotal([row(2), row(3), row(-1)])).toBe(5);
    expect(unreadTotal([])).toBe(0);
  });
});
