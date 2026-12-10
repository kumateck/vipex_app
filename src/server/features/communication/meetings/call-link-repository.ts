import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db/config';
import { commMeetings, commThreads } from '@/db/schemas';

/** The open guest link (meeting) of a group call, if one is being shared. */
export async function getOpenCallLinkRepo(callId: string) {
  const [row] = await db
    .select({ id: commMeetings.id, joinCode: commMeetings.joinCode, status: commMeetings.status })
    .from(commMeetings)
    .where(
      and(eq(commMeetings.callId, callId), inArray(commMeetings.status, ['scheduled', 'live'])),
    )
    .limit(1);
  return row ?? null;
}

/** Any guest link a call ever had, open or closed (the call id is unique on meetings). */
export async function getAnyCallLinkRepo(callId: string) {
  const [row] = await db
    .select({ id: commMeetings.id })
    .from(commMeetings)
    .where(eq(commMeetings.callId, callId))
    .limit(1);
  return row ?? null;
}

export async function getThreadSummaryRepo(companyId: string, threadId: string) {
  const [row] = await db
    .select({ threadType: commThreads.threadType, title: commThreads.title })
    .from(commThreads)
    .where(and(eq(commThreads.companyId, companyId), eq(commThreads.id, threadId)))
    .limit(1);
  return row ?? null;
}

/** Opens a live guest link for a call; a closed earlier link for the same call is reopened. */
export async function openCallLinkRepo(input: {
  companyId: string;
  hostUserId: string;
  callId: string;
  title: string;
  callType: string;
  joinCode: string;
}) {
  const existing = await getAnyCallLinkRepo(input.callId);
  const now = new Date();
  if (existing) {
    const [row] = await db
      .update(commMeetings)
      .set({
        status: 'live',
        hostUserId: input.hostUserId,
        joinCode: input.joinCode,
        startedAt: now,
        endedAt: null,
        updatedAt: now,
      })
      .where(eq(commMeetings.id, existing.id))
      .returning({ id: commMeetings.id, joinCode: commMeetings.joinCode });
    return row!;
  }
  const [row] = await db
    .insert(commMeetings)
    .values({
      companyId: input.companyId,
      hostUserId: input.hostUserId,
      callId: input.callId,
      title: input.title,
      callType: input.callType === 'video' ? 'video' : 'audio',
      status: 'live',
      startedAt: now,
      allowGuests: true,
      joinCode: input.joinCode,
    })
    .returning({ id: commMeetings.id, joinCode: commMeetings.joinCode });
  return row!;
}
