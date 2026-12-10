import { describe, expect, test } from 'bun:test';
import type { CommunicationThread, MobileUserOption } from '@mobile/types/communication';
import type { ConversationMessage } from '../types/conversation.types';
import { copyTextOf, forwardTargets, isForwardable, isForwarded } from './forward';
import { availableActions } from './message-state';

function message(patch: Partial<ConversationMessage>): ConversationMessage {
  return {
    id: 'm1',
    threadId: 't1',
    senderUserId: 'u2',
    body: 'Hello',
    messageType: 'text',
    createdAt: '2026-12-07T08:00:00.000Z',
    ...patch,
  } as ConversationMessage;
}

function thread(patch: Partial<CommunicationThread>): CommunicationThread {
  return { id: 't', threadType: 'direct', title: null, lastMessageAt: null, ...patch };
}

describe('forward', () => {
  test('calls, meetings, deleted and unsent messages cannot be forwarded', () => {
    expect(isForwardable(message({}))).toBe(true);
    expect(isForwardable(message({ messageType: 'audio' }))).toBe(true);
    expect(isForwardable(message({ messageType: 'call' }))).toBe(false);
    expect(isForwardable(message({ messageType: 'meeting' }))).toBe(false);
    expect(isForwardable(message({ deletedAt: '2026-12-07T08:01:00.000Z' }))).toBe(false);
    expect(isForwardable(message({ _optimistic: true }))).toBe(false);
    expect(availableActions(message({ messageType: 'call' }), 'u1').forward).toBe(false);
  });

  test('marks forwarded copies', () => {
    expect(isForwarded(message({ metadataJson: { forwardedFrom: { messageId: 'x' } } }))).toBe(
      true,
    );
    expect(isForwarded(message({ metadataJson: { forwardedFrom: null } }))).toBe(false);
  });

  test('targets leave out this chat, archived chats and channels; newest first', () => {
    const users = new Map([['u9', { id: 'u9', fullname: 'Kofi Boateng' } as MobileUserOption]]);
    const targets = forwardTargets(
      [
        thread({ id: 'here', threadType: 'group', title: 'Here' }),
        thread({ id: 'old', directPeerUserId: 'u9', lastMessageAt: '2026-12-01T00:00:00Z' }),
        thread({
          id: 'new',
          threadType: 'group',
          title: 'Ops',
          lastMessageAt: '2026-12-06T00:00:00Z',
        }),
        thread({ id: 'gone', threadType: 'group', title: 'Old', isArchived: true }),
        thread({ id: 'chan', threadType: 'channel', title: 'Voice' }),
      ],
      users,
      'here',
    );
    expect(targets).toEqual([
      { id: 'new', label: 'Ops', kind: 'group' },
      { id: 'old', label: 'Kofi Boateng', kind: 'direct' },
    ]);
  });

  test('copies one text as is, several as "Sender: text" lines in order', () => {
    const a = message({ id: 'a', body: 'First', createdAt: '2026-12-07T08:00:00Z' });
    const b = message({
      id: 'b',
      body: 'Second',
      senderUserId: 'u1',
      createdAt: '2026-12-07T08:05:00Z',
    });
    const gone = message({ id: 'c', body: 'x', deletedAt: '2026-12-07T08:06:00Z' });
    const name = (m: ConversationMessage) => (m.senderUserId === 'u1' ? 'You' : 'Ama');
    expect(copyTextOf([a], name)).toBe('First');
    expect(copyTextOf([b, gone, a], name)).toBe('Ama: First\nYou: Second');
  });
});
