import { desc, inArray } from 'drizzle-orm';
import { db } from '@/db/config';
import { commMessages } from '@/db/schemas';

export type ThreadLastMessage = {
  senderUserId: string | null;
  messageType: string;
  /** Up to 120 characters of text; null for attachments, calls and deleted messages. */
  preview: string | null;
  deleted: boolean;
  createdAt: string;
};

const PREVIEW_LENGTH = 120;

export function toLastMessage(row: {
  senderUserId: string | null;
  messageType: string;
  body: string | null;
  isDeleted: boolean;
  createdAt: Date;
}): ThreadLastMessage {
  const text = row.isDeleted ? '' : (row.body ?? '').replace(/\s+/g, ' ').trim();
  return {
    senderUserId: row.senderUserId,
    messageType: row.messageType,
    preview: text ? text.slice(0, PREVIEW_LENGTH) : null,
    deleted: row.isDeleted,
    createdAt: row.createdAt.toISOString(),
  };
}

/** The newest message of each thread, one indexed lookup per thread via DISTINCT ON. */
export async function listLastMessagesRepo(threadIds: string[]) {
  if (!threadIds.length) return new Map<string, ThreadLastMessage>();
  const rows = await db
    .selectDistinctOn([commMessages.threadId], {
      threadId: commMessages.threadId,
      senderUserId: commMessages.senderUserId,
      messageType: commMessages.messageType,
      body: commMessages.body,
      isDeleted: commMessages.isDeleted,
      createdAt: commMessages.createdAt,
    })
    .from(commMessages)
    .where(inArray(commMessages.threadId, threadIds))
    .orderBy(commMessages.threadId, desc(commMessages.createdAt), desc(commMessages.id));
  return new Map(rows.map((row) => [row.threadId, toLastMessage(row)]));
}
