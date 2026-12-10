import { describe, expect, it } from 'bun:test';
import type { CommunicationMessage } from '@mobile/types/communication';
import { mergeUpdatedMessage } from './message-merge';

const message = (id: string, body: string) =>
  ({
    id,
    threadId: 't',
    body,
    messageType: 'text',
    createdAt: '2026-12-07T09:00:00Z',
  }) as CommunicationMessage;

describe('mergeUpdatedMessage', () => {
  it('replaces the changed message and keeps the order', () => {
    const list = [message('a', 'one'), message('b', 'two')];
    const next = mergeUpdatedMessage(list, {
      ...message('b', 'edited'),
      editedAt: '2026-12-07T09:01:00Z',
    });
    expect(next.map((m) => m.body)).toEqual(['one', 'edited']);
    expect(next[0]).toBe(list[0]);
  });

  it('returns the same list when the message is not loaded', () => {
    const list = [message('a', 'one')];
    expect(mergeUpdatedMessage(list, message('z', 'other'))).toBe(list);
  });
});
