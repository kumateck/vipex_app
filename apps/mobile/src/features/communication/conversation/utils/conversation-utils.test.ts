import { describe, expect, test } from 'bun:test';
import type { ConversationMessage } from '../types/conversation.types';
import {
  availableActions,
  latestPinned,
  myReaction,
  reactionSummary,
  readStatus,
} from './message-state';
import { buildTimeline } from './timeline';

const base = Date.parse('2026-12-07T09:00:00Z');
const at = (minutes: number) => new Date(base + minutes * 60_000).toISOString();
const msg = (
  id: string,
  sender: string,
  minutes: number,
  extra: Partial<ConversationMessage> = {},
) =>
  ({
    id,
    threadId: 't',
    senderUserId: sender,
    body: `text ${id}`,
    messageType: 'text',
    metadataJson: {},
    createdAt: at(minutes),
    editedAt: null,
    deletedAt: null,
    ...extra,
  }) as ConversationMessage;

describe('timeline', () => {
  test('adds a day chip and clusters close messages from one sender', () => {
    const rows = buildTimeline([
      msg('a', 'u1', 0),
      msg('b', 'u1', 2),
      msg('c', 'u2', 3),
      msg('d', 'u2', 20),
      msg('d', 'u2', 20),
    ]);
    const shuffled = buildTimeline([msg('y', 'u1', 9), msg('x', 'u1', 1)]);
    expect(shuffled.flatMap((row) => (row.type === 'message' ? [row.message.id] : []))).toEqual([
      'x',
      'y',
    ]);
    expect(rows[0]!.type).toBe('day');
    const marks = rows.flatMap((row) =>
      row.type === 'message' ? [[row.message.id, row.firstInCluster, row.lastInCluster]] : [],
    );
    expect(marks).toEqual([
      ['a', true, false],
      ['b', false, true],
      ['c', true, true],
      ['d', true, true],
    ]);
  });
});

describe('message state', () => {
  const reactions = {
    reactions: [
      { emoji: '👍', userId: 'u2' },
      { emoji: '❤️', userId: 'me' },
      { emoji: '👍', userId: 'u3' },
    ],
  };

  test('groups reactions and marks your own', () => {
    const m = msg('a', 'u1', 0, { metadataJson: reactions });
    expect(reactionSummary(m, 'me')).toEqual([
      { emoji: '👍', count: 2, mine: false },
      { emoji: '❤️', count: 1, mine: true },
    ]);
    expect(myReaction(m, 'me')).toBe('❤️');
  });

  test('offers edit and delete only on your own recent messages', () => {
    const mine = msg('a', 'me', 0);
    expect(availableActions(mine, 'me', base + 60_000)).toMatchObject({
      edit: true,
      delete: true,
      report: false,
    });
    expect(availableActions(mine, 'me', base + 6 * 60_000)).toMatchObject({
      edit: false,
      delete: false,
    });
    expect(availableActions(msg('b', 'u2', 0), 'me', base)).toMatchObject({
      edit: false,
      report: true,
    });
    const deleted = msg('c', 'u2', 0, { deletedAt: at(1) });
    expect(Object.values(availableActions(deleted, 'me', base)).some(Boolean)).toBe(false);
    const photo = msg('d', 'me', 0, { body: null, messageType: 'image' });
    expect(availableActions(photo, 'me', base)).toMatchObject({
      edit: false,
      copy: false,
      delete: true,
    });
  });

  test('shows read once someone else has read past the message', () => {
    const m = msg('a', 'me', 5);
    expect(readStatus(m, [{ userId: 'u2', lastReadMessageAt: at(4) }], 'me')).toBe('sent');
    expect(readStatus(m, [{ userId: 'me', lastReadMessageAt: at(9) }], 'me')).toBe('sent');
    expect(readStatus(m, [{ userId: 'u2', lastReadMessageAt: at(5) }], 'me')).toBe('read');
    expect(readStatus({ ...m, _optimistic: true }, [], 'me')).toBe('sending');
  });

  test('finds the latest pinned message', () => {
    const pinned = { pinnedByUserIds: ['u2'] };
    expect(
      latestPinned([
        msg('a', 'u1', 0, { metadataJson: pinned }),
        msg('b', 'u1', 1, { metadataJson: pinned }),
        msg('c', 'u1', 2),
      ])?.id,
    ).toBe('b');
    expect(latestPinned([msg('a', 'u1', 0)])).toBeNull();
  });
});
