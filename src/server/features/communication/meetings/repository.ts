import { and, asc, desc, eq, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { commMeetingInvitees, commMeetingLobbyRequests, commMeetings, users } from '@/db/schemas';
import { isMeetingRecurrence } from '@/shared/meetings/recurrence';
import type { MeetingCreateInput, MeetingInviteeItem, MeetingItem } from './dto';

export type MeetingRow = typeof commMeetings.$inferSelect & { hostName: string };

const meetingColumns = {
  meeting: commMeetings,
  hostName: users.fullname,
};

function toRow(record: { meeting: typeof commMeetings.$inferSelect; hostName: string | null }) {
  return { ...record.meeting, hostName: record.hostName ?? 'Host' } satisfies MeetingRow;
}

export function toMeetingItem(row: MeetingRow, userId: string, inviteeCount: number): MeetingItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    callType: row.callType,
    status: row.status,
    startsAt: row.startsAt?.toISOString() ?? null,
    durationMinutes: row.durationMinutes,
    joinCode: row.joinCode,
    allowGuests: row.allowGuests,
    recurrence: isMeetingRecurrence(row.recurrence) ? row.recurrence : 'none',
    recurrenceUntil: row.recurrenceUntil?.toISOString() ?? null,
    hostUserId: row.hostUserId,
    hostName: row.hostName,
    isHost: row.hostUserId === userId,
    inviteeCount,
    startedAt: row.startedAt?.toISOString() ?? null,
    endedAt: row.endedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getMeetingByIdRepo(companyId: string, id: string) {
  const [record] = await db
    .select(meetingColumns)
    .from(commMeetings)
    .leftJoin(users, eq(users.id, commMeetings.hostUserId))
    .where(and(eq(commMeetings.companyId, companyId), eq(commMeetings.id, id)))
    .limit(1);
  return record ? toRow(record) : null;
}

export async function getMeetingByCodeRepo(joinCode: string) {
  const [record] = await db
    .select(meetingColumns)
    .from(commMeetings)
    .leftJoin(users, eq(users.id, commMeetings.hostUserId))
    .where(eq(commMeetings.joinCode, joinCode))
    .limit(1);
  return record ? toRow(record) : null;
}

/** Meetings the user hosts or is invited to, upcoming first or most recent first. */
export async function listMeetingsForUserRepo(input: {
  companyId: string;
  userId: string;
  scope: 'upcoming' | 'past';
}) {
  const invited = db
    .select({ id: commMeetingInvitees.meetingId })
    .from(commMeetingInvitees)
    .where(eq(commMeetingInvitees.userId, input.userId));
  const open = inArray(commMeetings.status, ['scheduled', 'live']);
  const records = await db
    .select({
      ...meetingColumns,
      inviteeCount: sql<number>`(select count(*)::int from ${commMeetingInvitees} where ${commMeetingInvitees.meetingId} = ${commMeetings.id})`,
    })
    .from(commMeetings)
    .leftJoin(users, eq(users.id, commMeetings.hostUserId))
    .where(
      and(
        eq(commMeetings.companyId, input.companyId),
        // Group-call guest links live with their call, not in the meetings list.
        isNull(commMeetings.callId),
        or(eq(commMeetings.hostUserId, input.userId), inArray(commMeetings.id, invited)),
        input.scope === 'upcoming' ? open : sql`not (${open})`,
      ),
    )
    .orderBy(
      input.scope === 'upcoming'
        ? sql`${commMeetings.startsAt} asc nulls first`
        : desc(commMeetings.createdAt),
    )
    .limit(100);
  return records.map((record) => ({ row: toRow(record), inviteeCount: record.inviteeCount }));
}

export async function listInviteesRepo(meetingId: string): Promise<MeetingInviteeItem[]> {
  const rows = await db
    .select({
      id: commMeetingInvitees.id,
      userId: commMeetingInvitees.userId,
      guestName: commMeetingInvitees.guestName,
      guestEmail: commMeetingInvitees.guestEmail,
      inviteToken: commMeetingInvitees.inviteToken,
      fullname: users.fullname,
      email: users.email,
    })
    .from(commMeetingInvitees)
    .leftJoin(users, eq(users.id, commMeetingInvitees.userId))
    .where(eq(commMeetingInvitees.meetingId, meetingId))
    .orderBy(asc(commMeetingInvitees.createdAt));
  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    name: row.fullname ?? row.guestName ?? 'Guest',
    email: row.userId ? (row.email ?? null) : row.guestEmail,
    isGuest: !row.userId,
    inviteToken: row.inviteToken,
  }));
}

export async function findUserInviteeRepo(meetingId: string, userId: string) {
  const [row] = await db
    .select({ id: commMeetingInvitees.id })
    .from(commMeetingInvitees)
    .where(
      and(eq(commMeetingInvitees.meetingId, meetingId), eq(commMeetingInvitees.userId, userId)),
    )
    .limit(1);
  return row ?? null;
}

export async function findGuestInviteeRepo(meetingId: string, inviteToken: string) {
  const [row] = await db
    .select({ id: commMeetingInvitees.id, guestName: commMeetingInvitees.guestName })
    .from(commMeetingInvitees)
    .where(
      and(
        eq(commMeetingInvitees.meetingId, meetingId),
        eq(commMeetingInvitees.inviteToken, inviteToken),
        isNotNull(commMeetingInvitees.inviteToken),
      ),
    )
    .limit(1);
  return row ?? null;
}

/** Active users of the company among `userIds`; others are dropped. */
export async function filterCompanyUserIdsRepo(companyId: string, userIds: string[]) {
  if (!userIds.length) return [];
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.companyId, companyId), inArray(users.id, userIds)));
  return rows.map((row) => row.id);
}

type Guest = { name: string; email: string | null; inviteToken: string };

export async function createMeetingRepo(
  input: Omit<MeetingCreateInput, 'guests'> & { joinCode: string; guests: Guest[] },
) {
  return db.transaction(async (tx) => {
    const [meeting] = await tx
      .insert(commMeetings)
      .values({
        companyId: input.companyId,
        hostUserId: input.userId,
        title: input.title,
        description: input.description,
        callType: input.callType,
        startsAt: input.startsAt,
        durationMinutes: input.durationMinutes,
        allowGuests: input.allowGuests,
        recurrence: input.recurrence,
        recurrenceUntil: input.recurrenceUntil,
        joinCode: input.joinCode,
      })
      .returning({ id: commMeetings.id });
    await insertInvitees(tx, meeting!.id, input.inviteeUserIds, input.guests);
    return meeting!.id;
  });
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function insertInvitees(
  tx: Tx | typeof db,
  meetingId: string,
  userIds: string[],
  guests: Guest[],
) {
  const values = [
    ...userIds.map((userId) => ({ meetingId, userId })),
    ...guests.map((guest) => ({
      meetingId,
      guestName: guest.name,
      guestEmail: guest.email,
      inviteToken: guest.inviteToken,
    })),
  ];
  if (!values.length) return;
  await tx.insert(commMeetingInvitees).values(values).onConflictDoNothing();
}

export async function updateMeetingRepo(input: {
  meetingId: string;
  patch: Partial<typeof commMeetings.$inferInsert>;
  addUserIds: string[];
  addGuests: Guest[];
  removeInviteeIds: string[];
}) {
  await db.transaction(async (tx) => {
    if (Object.keys(input.patch).length) {
      await tx
        .update(commMeetings)
        .set({ ...input.patch, updatedAt: new Date() })
        .where(eq(commMeetings.id, input.meetingId));
    }
    if (input.removeInviteeIds.length) {
      await tx
        .delete(commMeetingInvitees)
        .where(
          and(
            eq(commMeetingInvitees.meetingId, input.meetingId),
            inArray(commMeetingInvitees.id, input.removeInviteeIds),
          ),
        );
    }
    await insertInvitees(tx, input.meetingId, input.addUserIds, input.addGuests);
  });
}

/** Moves a scheduled meeting to live on its first join. */
export async function markMeetingLiveRepo(meetingId: string) {
  const rows = await db
    .update(commMeetings)
    .set({ status: 'live', startedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(commMeetings.id, meetingId), eq(commMeetings.status, 'scheduled')))
    .returning({ id: commMeetings.id });
  return rows.length > 0;
}

export async function closeMeetingRepo(meetingId: string, status: 'ended' | 'cancelled') {
  const [row] = await db
    .update(commMeetings)
    .set({ status, endedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(commMeetings.id, meetingId), inArray(commMeetings.status, ['scheduled', 'live'])))
    .returning({ id: commMeetings.id });
  return Boolean(row);
}

export async function getUserIdentityRepo(userId: string) {
  const [row] = await db
    .select({ fullname: users.fullname, companyId: users.companyId })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row ?? null;
}

/** Moves a repeating meeting to its next occurrence: scheduled again, same link. */
export async function rescheduleMeetingRepo(meetingId: string, startsAt: Date) {
  await db.transaction(async (tx) => {
    await tx
      .update(commMeetings)
      .set({ status: 'scheduled', startsAt, startedAt: null, endedAt: null, updatedAt: new Date() })
      .where(eq(commMeetings.id, meetingId));
    // Admissions were for the occurrence that ended; people ask again next time.
    await tx
      .delete(commMeetingLobbyRequests)
      .where(eq(commMeetingLobbyRequests.meetingId, meetingId));
  });
}
