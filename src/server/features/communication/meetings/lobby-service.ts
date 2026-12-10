import { BadRequest, Forbidden, NotFound, TooManyRequests } from '@/server/utils/http-error';
import { emitCommunicationMeetingLobby } from '../realtime';
import type { MeetingActor, MeetingLobbyRequestItem } from './dto';
import { createSecret } from './codes';
import {
  countWaitingRepo,
  createLobbyRequestRepo,
  decideLobbyRequestRepo,
  listWaitingRepo,
} from './lobby-repository';
import { getMeetingByIdRepo, type MeetingRow } from './repository';

const MAX_WAITING = 30;

/** Puts someone in the lobby and tells the host. */
export async function askToJoinSvc(
  row: MeetingRow,
  joiner: { userId: string | null; displayName: string },
) {
  if ((await countWaitingRepo(row.id)) >= MAX_WAITING) {
    throw TooManyRequests('The lobby is full. Please try again in a moment.');
  }
  const request = await createLobbyRequestRepo({
    meetingId: row.id,
    userId: joiner.userId,
    displayName: joiner.displayName,
    requestKey: createSecret(),
  });
  emitCommunicationMeetingLobby(row.companyId, row.hostUserId, {
    meetingId: row.id,
    waiting: await countWaitingRepo(row.id),
  });
  return request;
}

async function requireHost(actor: MeetingActor, id: string) {
  const row = await getMeetingByIdRepo(actor.companyId, id);
  if (!row) throw NotFound('Meeting not found');
  if (row.hostUserId !== actor.userId) throw Forbidden('Only the host can manage the lobby');
  return row;
}

export async function listLobbySvc(
  actor: MeetingActor & { id: string },
): Promise<MeetingLobbyRequestItem[]> {
  await requireHost(actor, actor.id);
  return listWaitingRepo(actor.id);
}

export async function decideLobbySvc(
  actor: MeetingActor & { id: string; requestId: string; decision: 'admitted' | 'declined' },
): Promise<MeetingLobbyRequestItem[]> {
  const row = await requireHost(actor, actor.id);
  const decided = await decideLobbyRequestRepo({
    meetingId: row.id,
    requestId: actor.requestId,
    status: actor.decision,
    decidedByUserId: actor.userId,
  });
  if (!decided) throw BadRequest('This person is no longer waiting');
  const waiting = await listWaitingRepo(row.id);
  emitCommunicationMeetingLobby(row.companyId, row.hostUserId, {
    meetingId: row.id,
    waiting: waiting.length,
  });
  return waiting;
}
