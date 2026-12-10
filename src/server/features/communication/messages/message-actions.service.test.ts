import { beforeEach, describe, expect, it, mock } from 'bun:test';
import type { CommunicationMessagesItem } from './dto';

const members = new Map<string, Set<string>>();
const created: Array<{ threadId: string; metadataJson: unknown }> = [];
const updates: string[] = [];
let stored: CommunicationMessagesItem | null = null;

mock.module('../access/repository', () => ({
  isThreadParticipantAccessRepo: async (input: { threadId: string; userId: string }) =>
    members.get(input.threadId)?.has(input.userId) ?? false,
  listThreadParticipantUserIdsAccessRepo: async (input: { threadId: string }) => [
    ...(members.get(input.threadId) ?? []),
  ],
}));
mock.module('./repository', () => ({
  getCommunicationMessageByIdRepo: async () => stored,
  createCommunicationMessagesRepo: async (input: { threadId: string; metadataJson: unknown }) => {
    created.push(input);
    return { inserted: true, message: { ...stored, id: `copy-${created.length}`, ...input } };
  },
}));
mock.module('./message-actions.repository', () => ({
  mutateCommunicationMessageMetadataRepo: async (input: {
    id: string;
    mutate: (metadata: unknown) => Record<string, unknown>;
  }) => {
    updates.push(input.id);
    return { ...stored, metadataJson: input.mutate(stored?.metadataJson) };
  },
  getThreadTypeRepo: async (input: { threadId: string }) =>
    input.threadId === 'group' ? 'group' : 'direct',
  listFlaggedCommunicationMessagesRepo: async () => [],
  listThreadReadPositionsRepo: async (input: { userIds: string[] }) =>
    input.userIds.map((userId) => ({ userId, lastReadMessageAt: null })),
}));
mock.module('../realtime', () => ({ emitCommunicationMessageCreated: () => undefined }));
mock.module('./message-realtime', () => ({
  emitCommunicationMessageUpdated: () => undefined,
  emitCommunicationThreadRead: () => undefined,
}));

const service = await import('./message-actions.service');
const actor = { companyId: 'company', userId: 'me' };

beforeEach(() => {
  members.clear();
  members.set('source', new Set(['me', 'peer']));
  members.set('target', new Set(['me', 'other']));
  members.set('foreign', new Set(['other']));
  created.length = 0;
  updates.length = 0;
  stored = {
    id: 'm1',
    threadId: 'source',
    senderUserId: 'peer',
    messageType: 'text',
    body: 'hello',
    metadataJson: { reactions: [{ emoji: '👍', userId: 'peer' }] },
    createdAt: '2026-12-06T10:00:00.000Z',
  };
});

describe('message action authorization', () => {
  it('lets a member pin a message without owning it', async () => {
    const result = await service.toggleCommunicationMessageFlagSvc({
      ...actor,
      id: 'm1',
      flag: 'pinnedByUserIds',
      enabled: true,
    });
    expect((result.metadataJson as Record<string, unknown>).pinnedByUserIds).toEqual(['me']);
  });

  it('lets any group member unpin for everyone but keeps direct pins and stars personal', async () => {
    members.set('group', new Set(['me', 'peer']));
    stored = {
      ...stored!,
      threadId: 'group',
      metadataJson: { pinnedByUserIds: ['peer'], starredByUserIds: ['peer'] },
    };
    const unpinned = await service.toggleCommunicationMessageFlagSvc({
      ...actor,
      id: 'm1',
      flag: 'pinnedByUserIds',
      enabled: false,
    });
    expect((unpinned.metadataJson as Record<string, unknown>).pinnedByUserIds).toEqual([]);
    const unstarred = await service.toggleCommunicationMessageFlagSvc({
      ...actor,
      id: 'm1',
      flag: 'starredByUserIds',
      enabled: false,
    });
    expect((unstarred.metadataJson as Record<string, unknown>).starredByUserIds).toEqual(['peer']);

    stored = { ...stored!, threadId: 'source', metadataJson: { pinnedByUserIds: ['peer'] } };
    const direct = await service.toggleCommunicationMessageFlagSvc({
      ...actor,
      id: 'm1',
      flag: 'pinnedByUserIds',
      enabled: false,
    });
    expect((direct.metadataJson as Record<string, unknown>).pinnedByUserIds).toEqual(['peer']);
  });

  it('rejects flags and reactions from non-members and on deleted messages', async () => {
    members.get('source')?.delete('me');
    await expect(
      service.toggleCommunicationMessageReactionSvc({
        ...actor,
        id: 'm1',
        emoji: '❤️',
        enabled: true,
      }),
    ).rejects.toThrow();
    members.get('source')?.add('me');
    stored = { ...stored!, deletedAt: stored!.createdAt };
    await expect(
      service.toggleCommunicationMessageFlagSvc({
        ...actor,
        id: 'm1',
        flag: 'starredByUserIds',
        enabled: true,
      }),
    ).rejects.toThrow();
    expect(updates).toHaveLength(0);
  });

  it('forwards only into conversations the actor belongs to', async () => {
    await expect(
      service.forwardCommunicationMessageSvc({
        ...actor,
        id: 'm1',
        threadIds: ['target', 'foreign'],
      }),
    ).rejects.toThrow('You do not have access to this thread');
    expect(created).toHaveLength(0);

    const result = await service.forwardCommunicationMessageSvc({
      ...actor,
      id: 'm1',
      threadIds: ['target', 'target'],
    });
    expect(result).toHaveLength(1);
    expect(created[0]?.threadId).toBe('target');
    expect((created[0]?.metadataJson as Record<string, unknown>).reactions).toBeUndefined();
  });

  it('refuses to forward call bubbles', async () => {
    stored = { ...stored!, messageType: 'call' };
    await expect(
      service.forwardCommunicationMessageSvc({ ...actor, id: 'm1', threadIds: ['target'] }),
    ).rejects.toThrow();
  });

  it('returns read positions for the other members only', async () => {
    const rows = await service.listCommunicationThreadReadStateSvc({
      ...actor,
      threadId: 'source',
    });
    expect(rows.map((row) => row.userId)).toEqual(['peer']);
    await expect(
      service.listCommunicationThreadReadStateSvc({ ...actor, threadId: 'foreign' }),
    ).rejects.toThrow();
  });
});
