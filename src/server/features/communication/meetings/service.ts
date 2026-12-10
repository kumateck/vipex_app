import { BadRequest, Forbidden, NotFound } from '@/server/utils/http-error';
import { emitCommunicationMeetingUpdated } from '../realtime';
import type {
  MeetingActor,
  MeetingCreateInput,
  MeetingDetail,
  MeetingItem,
  MeetingUpdateInput,
} from './dto';
import { createSecret, newJoinCode } from './codes';
import { isMeetingRecurrence } from '@/shared/meetings/recurrence';
import { sendMeetingInvitations } from './invitations';
import { assertRecurrence, rollForwardIfDue, scheduleNextOccurrence } from './recurrence-service';
import {
  closeMeetingRepo,
  createMeetingRepo,
  filterCompanyUserIdsRepo,
  findUserInviteeRepo,
  getMeetingByIdRepo,
  listInviteesRepo,
  listMeetingsForUserRepo,
  toMeetingItem,
  updateMeetingRepo,
  type MeetingRow,
} from './repository';

const MAX_INVITEES = 100;

function withTokens(guests: Array<{ name: string; email: string | null }>) {
  return guests.map((guest) => ({
    name: guest.name.trim(),
    email: guest.email?.trim() || null,
    inviteToken: createSecret(),
  }));
}

/** Tells the host and every invited colleague that the meeting changed. */
export async function notifyMeeting(row: MeetingRow) {
  const invitees = await listInviteesRepo(row.id);
  const userIds = [
    row.hostUserId,
    ...invitees.flatMap((item) => (item.userId ? [item.userId] : [])),
  ];
  emitCommunicationMeetingUpdated(row.companyId, userIds, row.id);
}

/** The meeting the actor hosts; anyone else gets 403, unknown ids 404. */
async function requireHostedMeeting(actor: MeetingActor, id: string) {
  const row = await getMeetingByIdRepo(actor.companyId, id);
  if (!row) throw NotFound('Meeting not found');
  if (row.hostUserId !== actor.userId) throw Forbidden('Only the host can change this meeting');
  return row;
}

export async function listMeetingsSvc(
  actor: MeetingActor & { scope: 'upcoming' | 'past' },
): Promise<MeetingItem[]> {
  const rows = await listMeetingsForUserRepo(actor);
  const current = await Promise.all(
    rows.map(async ({ row, inviteeCount }) => ({ row: await rollForwardIfDue(row), inviteeCount })),
  );
  return current
    .filter(({ row }) => actor.scope === 'past' || ['scheduled', 'live'].includes(row.status))
    .map(({ row, inviteeCount }) => toMeetingItem(row, actor.userId, inviteeCount));
}

/** Host and invitees can open the details; only the host sees guests' personal links. */
export async function getMeetingSvc(actor: MeetingActor & { id: string }): Promise<MeetingDetail> {
  const found = await getMeetingByIdRepo(actor.companyId, actor.id);
  if (!found) throw NotFound('Meeting not found');
  const row = await rollForwardIfDue(found);
  const isHost = row.hostUserId === actor.userId;
  if (!isHost && !(await findUserInviteeRepo(row.id, actor.userId))) {
    throw Forbidden('You are not invited to this meeting');
  }
  const invitees = await listInviteesRepo(row.id);
  return {
    ...toMeetingItem(row, actor.userId, invitees.length),
    invitees: invitees.map((item) => (isHost ? item : { ...item, inviteToken: null })),
  };
}

export async function createMeetingSvc(input: MeetingCreateInput): Promise<MeetingDetail> {
  if (input.inviteeUserIds.length + input.guests.length > MAX_INVITEES) {
    throw BadRequest(`A meeting can have at most ${MAX_INVITEES} invitees`);
  }
  if (input.guests.length && !input.allowGuests) {
    throw BadRequest('Turn on outside guests to invite people without an account');
  }
  assertRecurrence(input);
  const userIds = await filterCompanyUserIdsRepo(
    input.companyId,
    [...new Set(input.inviteeUserIds)].filter((id) => id !== input.userId),
  );
  const guests = withTokens(input.guests);
  const id = await createMeetingRepo({
    ...input,
    inviteeUserIds: userIds,
    guests,
    joinCode: newJoinCode(),
  });
  const row = await getMeetingByIdRepo(input.companyId, id);
  if (row) {
    await notifyMeeting(row);
    void sendMeetingInvitations(row, {
      userIds,
      inviteTokens: guests.map((guest) => guest.inviteToken),
    });
  }
  return getMeetingSvc({ companyId: input.companyId, userId: input.userId, id });
}

export async function updateMeetingSvc(input: MeetingUpdateInput): Promise<MeetingDetail> {
  const row = await requireHostedMeeting(input, input.id);
  if (row.status === 'ended' || row.status === 'cancelled') {
    throw BadRequest('This meeting has already finished');
  }
  const allowGuests = input.allowGuests ?? row.allowGuests;
  if (input.addGuests?.length && !allowGuests) {
    throw BadRequest('Turn on outside guests to invite people without an account');
  }
  const recurrence =
    input.recurrence ?? (isMeetingRecurrence(row.recurrence) ? row.recurrence : 'none');
  const recurrenceUntil =
    input.recurrenceUntil === undefined ? row.recurrenceUntil : input.recurrenceUntil;
  assertRecurrence({
    recurrence,
    recurrenceUntil,
    startsAt: input.startsAt === undefined ? row.startsAt : input.startsAt,
  });
  const existing = await listInviteesRepo(row.id);
  const removing = new Set(input.removeInviteeIds ?? []);
  const kept = existing.filter((item) => !removing.has(item.id)).length;
  if (kept + (input.addUserIds?.length ?? 0) + (input.addGuests?.length ?? 0) > MAX_INVITEES) {
    throw BadRequest(`A meeting can have at most ${MAX_INVITEES} invitees`);
  }
  const addUserIds = await filterCompanyUserIdsRepo(
    input.companyId,
    (input.addUserIds ?? []).filter((id) => id !== row.hostUserId),
  );
  const patch = {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.startsAt !== undefined && row.status === 'scheduled'
      ? { startsAt: input.startsAt }
      : {}),
    ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
    ...(input.allowGuests !== undefined ? { allowGuests: input.allowGuests } : {}),
    ...(input.recurrence !== undefined ? { recurrence: input.recurrence } : {}),
    ...(input.recurrenceUntil !== undefined ? { recurrenceUntil: input.recurrenceUntil } : {}),
  };
  const newGuests = withTokens(input.addGuests ?? []);
  await updateMeetingRepo({
    meetingId: row.id,
    patch,
    addUserIds,
    addGuests: newGuests,
    removeInviteeIds: [...removing],
  });
  await notifyMeeting(row);
  // Only people added now are invited; everyone else already has the link.
  const updated = await getMeetingByIdRepo(row.companyId, row.id);
  if (updated) {
    void sendMeetingInvitations(updated, {
      userIds: addUserIds,
      inviteTokens: newGuests.map((guest) => guest.inviteToken),
    });
  }
  return getMeetingSvc({ companyId: input.companyId, userId: input.userId, id: row.id });
}

/** Cancel a meeting that has not started, or end one in progress. */
export async function closeMeetingSvc(
  actor: MeetingActor & { id: string; action: 'cancel' | 'end' },
): Promise<MeetingDetail> {
  const row = await requireHostedMeeting(actor, actor.id);
  if (actor.action === 'cancel' && row.status === 'live') {
    throw BadRequest('End the meeting instead; it has already started');
  }
  // Ending one occurrence of a repeating meeting schedules the next; cancel stops the series.
  if (actor.action === 'end' && (await scheduleNextOccurrence(row))) {
    await notifyMeeting(row);
    return getMeetingSvc(actor);
  }
  const closed = await closeMeetingRepo(row.id, actor.action === 'cancel' ? 'cancelled' : 'ended');
  if (!closed) throw BadRequest('This meeting has already finished');
  await notifyMeeting(row);
  return getMeetingSvc(actor);
}
