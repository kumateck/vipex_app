import { ensureCompanyModuleEnabledSvc } from '@/server/features/company-modules/service';
import { BadRequest, NotFound } from '@/server/utils/http-error';
import type { MeetingJoinResult, MeetingPublicSummary } from './dto';
import { isJoinCode } from './codes';
import { decideMeetingJoin, type MeetingJoiner } from './join-decision';
import { getLobbyRequestByKeyRepo, getUserLobbyRequestRepo } from './lobby-repository';
import { askToJoinSvc } from './lobby-service';
import { rollForwardIfDue } from './recurrence-service';
import { notifyMeeting } from './service';
import { signMeetingToken } from './livekit';
import { callLinkGate, guestIdentity, memberCallId } from './call-link-join';
import {
  findGuestInviteeRepo,
  findUserInviteeRepo,
  getMeetingByCodeRepo,
  getUserIdentityRepo,
  markMeetingLiveRepo,
  type MeetingRow,
} from './repository';

const CALLS_MODULE = 'communication_calls_livekit';

async function requireMeeting(code: string) {
  const found = isJoinCode(code) ? await getMeetingByCodeRepo(code) : null;
  if (!found) throw NotFound('This meeting link is not valid');
  await ensureCompanyModuleEnabledSvc(found.companyId, CALLS_MODULE);
  return rollForwardIfDue(found);
}

type Lobby = { status: string; requestKey: string } | null;

async function resolve(
  row: MeetingRow,
  joiner: MeetingJoiner,
  identity: { id: string; name: string; userId: string | null },
  lobby: Lobby,
  askAgain: boolean,
  requestOrigin: string | null,
): Promise<MeetingJoinResult> {
  if (lobby?.status === 'declined' && !askAgain) return { status: 'declined' };
  const gate = await callLinkGate(row);
  if (gate.ended) return { status: 'ended' };
  // A shared group-call link lets anyone who has it straight in.
  const who: MeetingJoiner = gate.roomName && joiner.kind !== 'host' ? { kind: 'invitee' } : joiner;
  const decision = decideMeetingJoin(row, who, new Date());
  switch (decision.outcome) {
    case 'ended':
      return { status: 'ended' };
    case 'guests_not_allowed':
      return { status: 'guests_not_allowed' };
    case 'not_started':
      return { status: 'not_started', opensAt: decision.opensAt.toISOString() };
    case 'lobby': {
      if (lobby?.status === 'waiting') return { status: 'waiting', requestKey: lobby.requestKey };
      const request = await askToJoinSvc(row, {
        userId: identity.userId,
        displayName: identity.name,
      });
      return { status: 'waiting', requestKey: request.requestKey };
    }
    case 'join': {
      // The first join starts the meeting: lists and details show it live right away.
      if (await markMeetingLiveRepo(row.id)) await notifyMeeting(row);
      const isHost = who.kind === 'host';
      return {
        status: 'joined',
        meetingId: row.id,
        title: row.title,
        isHost,
        livekit: await signMeetingToken({
          meetingId: row.id,
          companyId: row.companyId,
          roomName: gate.roomName,
          identity: identity.id === 'guest-pending' ? guestIdentity() : identity.id,
          displayName: identity.name,
          isHost,
          requestOrigin,
        }),
      };
    }
  }
}

export async function getMeetingPublicSummarySvc(code: string): Promise<MeetingPublicSummary> {
  const row = await requireMeeting(code);
  return {
    title: row.title,
    hostName: row.hostName,
    callType: row.callType,
    status: row.status,
    startsAt: row.startsAt?.toISOString() ?? null,
    durationMinutes: row.durationMinutes,
    allowGuests: row.allowGuests,
  };
}

/** Signed-in join. Colleagues from the host's company who were not invited ask in the lobby. */
export async function joinMeetingAsUserSvc(input: {
  userId: string;
  code: string;
  askAgain: boolean;
  requestOrigin: string | null;
}): Promise<MeetingJoinResult> {
  const row = await requireMeeting(input.code);
  const user = await getUserIdentityRepo(input.userId);
  if (!user) throw NotFound('User not found');
  // A member of the group opens the call itself, not a guest seat.
  const callId = await memberCallId(row, input.userId);
  if (callId) return { status: 'in_call', callId };
  const sameCompany = user.companyId === row.companyId;
  const request = await getUserLobbyRequestRepo(row.id, input.userId);
  let joiner: MeetingJoiner = { kind: sameCompany ? 'colleague' : 'guest' };
  if (row.hostUserId === input.userId) joiner = { kind: 'host' };
  else if (sameCompany && (await findUserInviteeRepo(row.id, input.userId)))
    joiner = { kind: 'invitee' };
  else if (request?.status === 'admitted') joiner = { kind: 'admitted' };
  return resolve(
    row,
    joiner,
    { id: input.userId, name: user.fullname, userId: input.userId },
    request,
    input.askAgain,
    input.requestOrigin,
  );
}

/** Join without an account: a personal invite link, a lobby request key, or a new request. */
export async function joinMeetingAsGuestSvc(input: {
  code: string;
  name: string;
  inviteToken: string | null;
  requestKey: string | null;
  askAgain: boolean;
  requestOrigin: string | null;
}): Promise<MeetingJoinResult> {
  const row = await requireMeeting(input.code);
  if (input.inviteToken) {
    const invitee = await findGuestInviteeRepo(row.id, input.inviteToken);
    if (invitee) {
      const name = invitee.guestName?.trim() || input.name.trim() || 'Guest';
      return resolve(
        row,
        { kind: 'invitee' },
        { id: `guest-${invitee.id}`, name, userId: null },
        null,
        false,
        input.requestOrigin,
      );
    }
  }
  const request = input.requestKey
    ? await getLobbyRequestByKeyRepo(row.id, input.requestKey)
    : null;
  if (request) {
    const joiner: MeetingJoiner = { kind: request.status === 'admitted' ? 'admitted' : 'guest' };
    return resolve(
      row,
      joiner,
      { id: `guest-${request.id}`, name: request.displayName, userId: null },
      request,
      input.askAgain,
      input.requestOrigin,
    );
  }
  const name = input.name.trim();
  if (!name) throw BadRequest('Enter your name to join');
  return resolve(
    row,
    { kind: 'guest' },
    { id: 'guest-pending', name, userId: null },
    null,
    false,
    input.requestOrigin,
  );
}
