import { describe, expect, it } from 'bun:test';
import { lastMessageLine } from './last-message-line';

const base = {
  senderUserId: 'u2',
  messageType: 'text',
  preview: 'See you at 3',
  deleted: false,
  createdAt: '2026-12-06T10:00:00.000Z',
};

describe('lastMessageLine', () => {
  it('returns null without a message', () => {
    expect(lastMessageLine(null, { currentUserId: 'u1' })).toBeNull();
  });

  it('prefixes your own messages with You', () => {
    expect(lastMessageLine({ ...base, senderUserId: 'u1' }, { currentUserId: 'u1' })).toBe(
      'You: See you at 3',
    );
  });

  it('prefixes the sender first name when a lookup is given', () => {
    const senderName = () => 'Ama Mensah';
    expect(lastMessageLine(base, { currentUserId: 'u1', senderName })).toBe('Ama: See you at 3');
    expect(lastMessageLine(base, { currentUserId: 'u1' })).toBe('See you at 3');
  });

  it('labels deleted messages, calls and attachments', () => {
    expect(
      lastMessageLine({ ...base, deleted: true, preview: null }, { currentUserId: 'u1' }),
    ).toBe('Message deleted');
    expect(
      lastMessageLine({ ...base, messageType: 'call', preview: null }, { currentUserId: 'u1' }),
    ).toBe('Call');
    expect(lastMessageLine({ ...base, preview: null }, { currentUserId: 'u1' })).toBe('Attachment');
  });
});
