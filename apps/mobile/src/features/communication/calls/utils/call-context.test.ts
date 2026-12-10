import { describe, expect, it } from 'bun:test';
import type { CommunicationThread, MobileUserOption } from '@mobile/types/communication';
import { callContextFor } from './call-context';

const users = new Map<string, MobileUserOption>([
  ['kofi', { id: 'kofi', fullname: 'Kofi Mensah', email: 'kofi@example.test' } as MobileUserOption],
]);

const direct = {
  id: 't-direct',
  threadType: 'direct',
  title: null,
  lastMessageAt: null,
  directPeerUserId: 'kofi',
} as CommunicationThread;

const group = { ...direct, id: 't-group', threadType: 'group', title: 'QA Dispatch' };

describe('callContextFor', () => {
  it('names a direct call after the other person', () => {
    const context = callContextFor(
      { threadId: 't-direct', initiatorUserId: 'kofi' },
      [direct],
      users,
    );
    expect(context).toEqual({
      threadId: 't-direct',
      title: 'Kofi Mensah',
      isGroup: false,
      callerName: 'Kofi Mensah',
    });
  });

  it('names a group call after the group and keeps the caller', () => {
    const context = callContextFor(
      { threadId: 't-group', initiatorUserId: 'kofi' },
      [group],
      users,
    );
    expect(context.title).toBe('QA Dispatch');
    expect(context.isGroup).toBe(true);
    expect(context.callerName).toBe('Kofi Mensah');
  });

  it('falls back to the caller when the chat is unknown', () => {
    const context = callContextFor({ threadId: 'missing', initiatorUserId: 'kofi' }, [], users);
    expect(context.title).toBe('Kofi Mensah');
    expect(callContextFor({ threadId: null, initiatorUserId: null }, [], users).title).toBe(
      'Someone',
    );
  });

  it('treats a conference as a group call', () => {
    const conference = { ...direct, id: 't-conf', threadType: 'conference', title: null };
    const context = callContextFor(
      { threadId: 't-conf', initiatorUserId: 'kofi' },
      [conference],
      users,
    );
    expect(context.isGroup).toBe(true);
    expect(context.title).toBe('Conference call');
    expect(context.callerName).toBe('Kofi Mensah');
  });
});
