import { and, asc, count, desc, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { commMeetingLobbyRequests } from '@/db/schemas';
import type { MeetingLobbyRequestItem } from './dto';

export type LobbyRequestRow = typeof commMeetingLobbyRequests.$inferSelect;

export function toLobbyItem(row: LobbyRequestRow): MeetingLobbyRequestItem {
  return {
    id: row.id,
    userId: row.userId,
    displayName: row.displayName,
    isGuest: !row.userId,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getLobbyRequestByKeyRepo(meetingId: string, requestKey: string) {
  const [row] = await db
    .select()
    .from(commMeetingLobbyRequests)
    .where(
      and(
        eq(commMeetingLobbyRequests.meetingId, meetingId),
        eq(commMeetingLobbyRequests.requestKey, requestKey),
      ),
    )
    .limit(1);
  return row ?? null;
}

/** The newest request a signed-in user made for this meeting, so a reload keeps their place. */
export async function getUserLobbyRequestRepo(meetingId: string, userId: string) {
  const [row] = await db
    .select()
    .from(commMeetingLobbyRequests)
    .where(
      and(
        eq(commMeetingLobbyRequests.meetingId, meetingId),
        eq(commMeetingLobbyRequests.userId, userId),
      ),
    )
    .orderBy(desc(commMeetingLobbyRequests.createdAt))
    .limit(1);
  return row ?? null;
}

export async function countWaitingRepo(meetingId: string) {
  const [row] = await db
    .select({ total: count() })
    .from(commMeetingLobbyRequests)
    .where(
      and(
        eq(commMeetingLobbyRequests.meetingId, meetingId),
        eq(commMeetingLobbyRequests.status, 'waiting'),
      ),
    );
  return row?.total ?? 0;
}

export async function createLobbyRequestRepo(input: {
  meetingId: string;
  userId: string | null;
  displayName: string;
  requestKey: string;
}) {
  const [row] = await db.insert(commMeetingLobbyRequests).values(input).returning();
  return row!;
}

export async function listWaitingRepo(meetingId: string) {
  const rows = await db
    .select()
    .from(commMeetingLobbyRequests)
    .where(
      and(
        eq(commMeetingLobbyRequests.meetingId, meetingId),
        eq(commMeetingLobbyRequests.status, 'waiting'),
      ),
    )
    .orderBy(asc(commMeetingLobbyRequests.createdAt));
  return rows.map(toLobbyItem);
}

/** Admits or declines a waiting request; returns null when it was already decided. */
export async function decideLobbyRequestRepo(input: {
  meetingId: string;
  requestId: string;
  status: 'admitted' | 'declined';
  decidedByUserId: string;
}) {
  const [row] = await db
    .update(commMeetingLobbyRequests)
    .set({ status: input.status, decidedByUserId: input.decidedByUserId, decidedAt: new Date() })
    .where(
      and(
        eq(commMeetingLobbyRequests.meetingId, input.meetingId),
        eq(commMeetingLobbyRequests.id, input.requestId),
        eq(commMeetingLobbyRequests.status, 'waiting'),
      ),
    )
    .returning();
  return row ?? null;
}
