import { describe, expect, test } from 'bun:test';
import { appendMeetingChat, decodeMeetingChat, encodeMeetingChat } from './meeting-chat';

describe('meeting chat payloads', () => {
  test('round-trips a message with the sender from LiveKit', () => {
    const data = encodeMeetingChat({
      id: 'a',
      text: '  hello ',
      sentAt: '2026-12-07T10:00:00.000Z',
    });
    expect(decodeMeetingChat(data, { identity: 'guest-1', name: 'Kofi' })).toEqual({
      id: 'a',
      senderId: 'guest-1',
      senderName: 'Kofi',
      text: 'hello',
      sentAt: '2026-12-07T10:00:00.000Z',
      own: false,
    });
  });

  test('ignores data that is not a chat message', () => {
    expect(decodeMeetingChat(new TextEncoder().encode('nope'), { identity: 'x' })).toBeNull();
    const empty = encodeMeetingChat({ id: 'b', text: '   ', sentAt: '' });
    expect(decodeMeetingChat(empty, { identity: 'x' })).toBeNull();
  });

  test('appends each message once', () => {
    const message = { id: 'a', senderId: 's', senderName: 'S', text: 't', sentAt: '', own: true };
    const once = appendMeetingChat([], message);
    expect(appendMeetingChat(once, message)).toBe(once);
  });
});
