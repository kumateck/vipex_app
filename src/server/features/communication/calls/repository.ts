import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { Conflict } from '@/server/utils/http-error';
import { db } from '@/db/config';
import { commCallSessions } from '@/db/schemas';
import type {
  CommunicationCallsCreateLivekitTokenInput,
  CommunicationCallsCreateInput,
  CommunicationCallsItem,
  CommunicationCallsListInput,
  CommunicationCallsUpdateStatusInput,
} from './dto';

/** The columns every call query returns; `toCallItem` turns a row into the API shape. */
export const callColumns = {
  id: commCallSessions.id,
  companyId: commCallSessions.companyId,
  threadId: commCallSessions.threadId,
  chatThreadId: commCallSessions.threadId,
  channelId: commCallSessions.channelId,
  initiatorUserId: commCallSessions.initiatorUserId,
  callType: commCallSessions.callType,
  status: commCallSessions.status,
  livekitRoomName: commCallSessions.livekitRoomName,
  startedAt: commCallSessions.startedAt,
  answeredAt: commCallSessions.answeredAt,
  declinedAt: commCallSessions.declinedAt,
  declinedByUserId: commCallSessions.declinedByUserId,
  endedAt: commCallSessions.endedAt,
  createdAt: commCallSessions.createdAt,
  updatedAt: commCallSessions.updatedAt,
};

type DateField = 'startedAt' | 'answeredAt' | 'declinedAt' | 'endedAt' | 'createdAt' | 'updatedAt';
type CallRow = Omit<CommunicationCallsItem, DateField> & Record<DateField, Date | null>;

const iso = (value: Date | null) => value?.toISOString() ?? null;

export function toCallItem(row: CallRow): CommunicationCallsItem {
  return {
    ...row,
    startedAt: iso(row.startedAt),
    answeredAt: iso(row.answeredAt),
    declinedAt: iso(row.declinedAt),
    endedAt: iso(row.endedAt),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

export async function listCommunicationCallsRepo(
  input: CommunicationCallsListInput,
): Promise<CommunicationCallsItem[]> {
  const where = [eq(commCallSessions.companyId, input.companyId)];
  if (input.threadId) where.push(eq(commCallSessions.threadId, input.threadId));
  if (input.channelId) where.push(eq(commCallSessions.channelId, input.channelId));
  if (input.status) where.push(eq(commCallSessions.status, input.status));

  const rows = await db
    .select(callColumns)
    .from(commCallSessions)
    .where(and(...where))
    .orderBy(desc(commCallSessions.createdAt), desc(commCallSessions.id));
  return rows.map(toCallItem);
}

export async function createCommunicationCallsRepo(
  input: CommunicationCallsCreateInput,
): Promise<CommunicationCallsItem> {
  const [created] = await db
    .insert(commCallSessions)
    .values({
      companyId: input.companyId,
      threadId: input.threadId ?? null,
      channelId: input.channelId ?? null,
      initiatorUserId: input.userId,
      callType: input.callType ?? 'audio',
      status: 'ringing',
      livekitRoomName: input.livekitRoomName ?? null,
    })
    .returning(callColumns);
  if (!created) throw new Error('Failed to create call session');
  return toCallItem(created);
}

export async function updateCommunicationCallStatusRepo(
  input: Pick<CommunicationCallsUpdateStatusInput, 'companyId' | 'id' | 'status'> & {
    expectedStatus?: string;
  },
): Promise<CommunicationCallsItem> {
  const now = new Date();
  const [updated] = await db
    .update(commCallSessions)
    .set({
      status: input.status,
      startedAt:
        input.status === 'active' ? sql`coalesce(${commCallSessions.startedAt}, now())` : undefined,
      endedAt: input.status === 'ended' || input.status === 'cancelled' ? now : undefined,
      updatedAt: now,
    })
    .where(
      and(
        eq(commCallSessions.id, input.id),
        eq(commCallSessions.companyId, input.companyId),
        input.expectedStatus ? eq(commCallSessions.status, input.expectedStatus) : undefined,
      ),
    )
    .returning(callColumns);

  if (!updated) throw Conflict('The call status changed, refresh and retry');
  return toCallItem(updated);
}

/** Ends a still-ringing offer as declined by `userId`; null when it stopped ringing first. */
export async function declineCommunicationCallRepo(input: {
  companyId: string;
  id: string;
  userId: string;
}): Promise<CommunicationCallsItem | null> {
  const now = new Date();
  const [updated] = await db
    .update(commCallSessions)
    .set({
      status: 'cancelled',
      declinedAt: now,
      declinedByUserId: input.userId,
      endedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(commCallSessions.id, input.id),
        eq(commCallSessions.companyId, input.companyId),
        inArray(commCallSessions.status, ['pending', 'ringing']),
      ),
    )
    .returning(callColumns);
  return updated ? toCallItem(updated) : null;
}

export async function getCommunicationCallByIdRepo(
  input: Pick<CommunicationCallsCreateLivekitTokenInput, 'companyId' | 'id'>,
): Promise<CommunicationCallsItem | null> {
  const [row] = await db
    .select(callColumns)
    .from(commCallSessions)
    .where(and(eq(commCallSessions.id, input.id), eq(commCallSessions.companyId, input.companyId)))
    .limit(1);
  return row ? toCallItem(row) : null;
}

export async function getLatestOpenChannelCallRepo(input: {
  companyId: string;
  channelId: string;
}): Promise<CommunicationCallsItem | null> {
  const [row] = await db
    .select(callColumns)
    .from(commCallSessions)
    .where(
      and(
        eq(commCallSessions.companyId, input.companyId),
        eq(commCallSessions.channelId, input.channelId),
        inArray(commCallSessions.status, ['pending', 'ringing', 'active']),
      ),
    )
    .orderBy(desc(commCallSessions.createdAt), desc(commCallSessions.id))
    .limit(1);
  return row ? toCallItem(row) : null;
}
