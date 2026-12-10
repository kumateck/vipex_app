import { describe, expect, it } from 'bun:test';
import type { CommunicationMessagesItem } from './dto';
import {
  applyThreadMessageFlag,
  withoutDirectMentions,
  applyMessageFlag,
  applyMessageReaction,
  buildForwardedMetadata,
  forwardRejectionReason,
  hasMessageFlag,
  uniqueForwardTargets,
} from './message-metadata';

const message: CommunicationMessagesItem = {
  id: 'message-1',
  threadId: 'thread-1',
  senderUserId: 'sender',
  messageType: 'text',
  body: 'Parcel is at the shelf',
  metadataJson: {
    pinnedByUserIds: ['a'],
    starredByUserIds: ['b'],
    reactions: [{ emoji: '👍', userId: 'a' }],
    mentionedUserIds: ['c'],
    mentionAll: true,
    attachments: [{ kind: 'image', url: 'https://files/1.png' }],
  },
  createdAt: '2026-12-06T10:00:00.000Z',
};

describe('message flags', () => {
  it('adds and removes only the actor and keeps other keys', () => {
    const pinned = applyMessageFlag(message.metadataJson, 'pinnedByUserIds', 'b', true);
    expect(pinned.pinnedByUserIds).toEqual(['a', 'b']);
    expect(pinned.starredByUserIds).toEqual(['b']);
    expect(hasMessageFlag(pinned, 'pinnedByUserIds', 'b')).toBe(true);
    const unpinned = applyMessageFlag(pinned, 'pinnedByUserIds', 'a', false);
    expect(unpinned.pinnedByUserIds).toEqual(['b']);
  });

  it('is idempotent and tolerates empty metadata', () => {
    const once = applyMessageFlag(null, 'starredByUserIds', 'a', true);
    expect(applyMessageFlag(once, 'starredByUserIds', 'a', true).starredByUserIds).toEqual(['a']);
  });
});

describe('direct-chat mentions', () => {
  it('drops mention fields in direct chats only', () => {
    const metadata: Record<string, unknown> = {
      mentionAll: true,
      mentionedUserIds: ['a'],
      replyToMessageId: 'r',
    };
    expect(withoutDirectMentions(metadata, 'direct')).toEqual({ replyToMessageId: 'r' });
    expect(withoutDirectMentions(metadata, 'group')).toEqual(metadata);
    expect(withoutDirectMentions(null, 'direct')).toBeNull();
  });
});

describe('shared group pins', () => {
  it('records each pinner in a group and clears all pins on unpin', () => {
    const pinned = applyThreadMessageFlag(
      { pinnedByUserIds: ['a'] },
      'pinnedByUserIds',
      'b',
      true,
      'group',
    );
    expect(pinned.pinnedByUserIds).toEqual(['a', 'b']);
    expect(
      applyThreadMessageFlag(pinned, 'pinnedByUserIds', 'c', false, 'group').pinnedByUserIds,
    ).toEqual([]);
  });

  it('keeps pins personal outside groups', () => {
    const result = applyThreadMessageFlag(
      { pinnedByUserIds: ['a', 'b'] },
      'pinnedByUserIds',
      'b',
      false,
      'direct',
    );
    expect(result.pinnedByUserIds).toEqual(['a']);
  });
});

describe('message reactions', () => {
  it('keeps one reaction per user', () => {
    const next = applyMessageReaction(message.metadataJson, 'a', '❤️', true);
    expect(next.reactions).toEqual([{ emoji: '❤️', userId: 'a' }]);
    const added = applyMessageReaction(next, 'b', '👍', true);
    expect(added.reactions).toHaveLength(2);
    expect(applyMessageReaction(added, 'a', '❤️', false).reactions).toEqual([
      { emoji: '👍', userId: 'b' },
    ]);
  });
});

describe('forwarding', () => {
  it('drops per-user and per-thread metadata and records the source', () => {
    const metadata = buildForwardedMetadata(message);
    expect(metadata.attachments).toEqual([{ kind: 'image', url: 'https://files/1.png' }]);
    for (const key of ['pinnedByUserIds', 'starredByUserIds', 'reactions', 'mentionAll']) {
      expect(key in metadata).toBe(false);
    }
    expect(metadata.forwardedFrom).toEqual({
      messageId: 'message-1',
      threadId: 'thread-1',
      senderUserId: 'sender',
      createdAt: '2026-12-06T10:00:00.000Z',
    });
  });

  it('rejects deleted, call and empty messages', () => {
    expect(forwardRejectionReason(message)).toBeNull();
    expect(forwardRejectionReason({ ...message, deletedAt: message.createdAt })).not.toBeNull();
    expect(forwardRejectionReason({ ...message, messageType: 'call' })).not.toBeNull();
    expect(forwardRejectionReason({ ...message, body: null, metadataJson: null })).not.toBeNull();
  });

  it('removes blank and duplicate targets', () => {
    expect(uniqueForwardTargets([' t1 ', 't1', '', 't2'])).toEqual(['t1', 't2']);
  });
});
