import { and, desc, eq, inArray, max, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { commMessages, commReadReceipts, commThreads, users } from '@/db/schemas';
import type { CommunicationMessagesItem } from './dto';
import { getCommunicationMessageByIdRepo } from './repository';
import { MAX_FLAGGED_MESSAGES, sharesPins, type MessageFlag } from './message-metadata';

/**
 * Replaces a message's metadata inside a row lock, so concurrent pins, stars and reactions
 * from different members cannot overwrite each other. It does not mark the message edited.
 */
export async function mutateCommunicationMessageMetadataRepo(input: {
  id: string;
  companyId: string;
  mutate: (metadata: unknown) => Record<string, unknown>;
}): Promise<CommunicationMessagesItem> {
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ metadataJson: commMessages.metadataJson })
      .from(commMessages)
      .where(and(eq(commMessages.id, input.id), eq(commMessages.isDeleted, false)))
      .for('update');
    if (!row) throw new Error('Message not found');
    await tx
      .update(commMessages)
      .set({ metadataJson: input.mutate(row.metadataJson), updatedAt: new Date() })
      .where(eq(commMessages.id, input.id));
  });
  const message = await getCommunicationMessageByIdRepo({
    id: input.id,
    companyId: input.companyId,
  });
  if (!message) throw new Error('Message not found');
  return message;
}

export async function getThreadTypeRepo(input: { companyId: string; threadId: string }) {
  const [row] = await db
    .select({ threadType: commThreads.threadType })
    .from(commThreads)
    .where(and(eq(commThreads.id, input.threadId), eq(commThreads.companyId, input.companyId)))
    .limit(1);
  return row?.threadType ?? null;
}

/**
 * Messages in one thread that the user has pinned or starred, newest first. In a group,
 * pins are shared, so every message anyone pinned is listed.
 */
export async function listFlaggedCommunicationMessagesRepo(input: {
  companyId: string;
  userId: string;
  threadId: string;
  flag: MessageFlag;
  threadType?: string | null;
}): Promise<CommunicationMessagesItem[]> {
  const flagged =
    input.flag === 'pinnedByUserIds' && sharesPins(input.threadType)
      ? sql`jsonb_array_length(coalesce(${commMessages.metadataJson} -> ${input.flag}, '[]'::jsonb)) > 0`
      : sql`coalesce(${commMessages.metadataJson} -> ${input.flag}, '[]'::jsonb) @> ${JSON.stringify([input.userId])}::jsonb`;
  const rows = await db
    .select({
      id: commMessages.id,
      threadId: commMessages.threadId,
      senderUserId: commMessages.senderUserId,
      senderName: users.fullname,
      messageType: commMessages.messageType,
      body: commMessages.body,
      metadataJson: commMessages.metadataJson,
      replyToMessageId: commMessages.replyToMessageId,
      editedAt: commMessages.editedAt,
      deletedAt: commMessages.deletedAt,
      createdAt: commMessages.createdAt,
    })
    .from(commMessages)
    .innerJoin(commThreads, eq(commThreads.id, commMessages.threadId))
    .leftJoin(users, eq(users.id, commMessages.senderUserId))
    .where(
      and(
        eq(commMessages.threadId, input.threadId),
        eq(commThreads.companyId, input.companyId),
        eq(commMessages.isDeleted, false),
        flagged,
      ),
    )
    .orderBy(desc(commMessages.createdAt), desc(commMessages.id))
    .limit(MAX_FLAGGED_MESSAGES);

  return rows.map((row) => ({
    ...row,
    editedAt: row.editedAt ? row.editedAt.toISOString() : null,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
    createdAt: row.createdAt ? row.createdAt.toISOString() : null,
  }));
}

/**
 * The newest message time each listed member has read in a thread. Receipts are written on
 * the latest message when a member opens the thread, so a message is read by that member when
 * it was created at or before this time.
 */
export async function listThreadReadPositionsRepo(input: {
  threadId: string;
  userIds: string[];
}): Promise<Array<{ userId: string; lastReadMessageAt: string | null }>> {
  if (!input.userIds.length) return [];
  const rows = await db
    .select({
      userId: commReadReceipts.userId,
      lastReadMessageAt: max(commMessages.createdAt),
    })
    .from(commReadReceipts)
    .innerJoin(commMessages, eq(commMessages.id, commReadReceipts.messageId))
    .where(
      and(
        eq(commMessages.threadId, input.threadId),
        inArray(commReadReceipts.userId, input.userIds),
      ),
    )
    .groupBy(commReadReceipts.userId);
  const byUser = new Map(rows.map((row) => [row.userId, row.lastReadMessageAt]));
  return input.userIds.map((userId) => {
    const value = byUser.get(userId);
    return { userId, lastReadMessageAt: value instanceof Date ? value.toISOString() : null };
  });
}
