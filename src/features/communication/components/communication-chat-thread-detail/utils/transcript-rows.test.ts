import { describe, expect, it } from 'bun:test';
import type { CommunicationMessage } from '../../../api/communication.api';
import { buildTranscriptRows, firstLinkIn, readReceiptFor, senderToneFor } from './transcript-rows';

function message(id: string, sender: string, at: string, type = 'text'): CommunicationMessage {
  return {
    id,
    threadId: 't',
    senderUserId: sender,
    messageType: type,
    body: id,
    metadataJson: null,
    createdAt: at,
  };
}

describe('buildTranscriptRows', () => {
  it('clusters consecutive messages from one sender and marks day starts', () => {
    const rows = buildTranscriptRows(
      [
        message('a', 'me', '2026-12-05T10:00:00'),
        message('b', 'me', '2026-12-05T10:01:00'),
        message('c', 'me', '2026-12-05T10:02:00'),
        message('d', 'peer', '2026-12-05T10:03:00'),
        message('e', 'peer', '2026-12-06T09:00:00'),
      ],
      'me',
    );
    expect(rows.map((row) => row.cluster)).toEqual(['first', 'middle', 'last', 'single', 'single']);
    expect(rows.map((row) => Boolean(row.dayLabel))).toEqual([true, false, false, false, true]);
    expect(rows.map((row) => row.isOwn)).toEqual([true, true, true, false, false]);
  });

  it('breaks clusters after a long gap and around call bubbles', () => {
    const rows = buildTranscriptRows(
      [
        message('a', 'me', '2026-12-05T10:00:00'),
        message('b', 'me', '2026-12-05T10:30:00'),
        message('c', 'me', '2026-12-05T10:31:00', 'call'),
        message('d', 'me', '2026-12-05T10:32:00'),
      ],
      'me',
    );
    expect(rows.map((row) => row.cluster)).toEqual(['single', 'single', 'single', 'single']);
  });
});

describe('readReceiptFor', () => {
  const sent = message('a', 'me', '2026-12-05T10:00:00.000Z');
  it('is read only when every other member has read past it', () => {
    expect(readReceiptFor(sent, [])).toBe('sent');
    expect(readReceiptFor(sent, [{ lastReadMessageAt: '2026-12-05T10:00:00.000Z' }])).toBe('read');
    expect(
      readReceiptFor(sent, [
        { lastReadMessageAt: '2026-12-05T11:00:00.000Z' },
        { lastReadMessageAt: null },
      ]),
    ).toBe('sent');
  });
});

describe('helpers', () => {
  it('gives each sender a stable tone from 1 to 6', () => {
    expect(senderToneFor('user-1')).toBe(senderToneFor('user-1'));
    expect(senderToneFor('user-2')).toBeGreaterThanOrEqual(1);
    expect(senderToneFor('user-2')).toBeLessThanOrEqual(6);
  });

  it('finds the first web link and ignores other schemes', () => {
    expect(firstLinkIn('see https://vipex.app/track?id=1.')?.href).toBe(
      'https://vipex.app/track?id=1',
    );
    expect(firstLinkIn('javascript:alert(1)')).toBeNull();
    expect(firstLinkIn(null)).toBeNull();
  });
});
