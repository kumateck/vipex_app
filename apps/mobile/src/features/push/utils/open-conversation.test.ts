import { describe, expect, test } from 'bun:test';
import { isConversationOpen, markConversationOpen } from './open-conversation';

describe('open conversation', () => {
  test('is open until released, and a later screen is not cleared by an earlier one', () => {
    const releaseA = markConversationOpen('a');
    expect(isConversationOpen('a')).toBe(true);
    const releaseB = markConversationOpen('b');
    releaseA();
    expect(isConversationOpen('b')).toBe(true);
    releaseB();
    expect(isConversationOpen('b')).toBe(false);
    expect(isConversationOpen(undefined)).toBe(false);
  });
});
