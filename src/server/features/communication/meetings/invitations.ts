import { sendMeetingInvitationEmail } from '@/server/services/mail/templates/meeting-invitation';
import { env } from '@/server/utils/env';
import { logger } from '@/server/utils/logger';
import { isMeetingRecurrence, recurrenceLabel } from '@/shared/meetings/recurrence';
import { createCommunicationMessagesSvc } from '../messages/service';
import { sendCommunicationPushToUsers } from '../push/sender';
import { createCommunicationThreadsSvc } from '../threads/service';
import type { MeetingInviteeItem } from './dto';
import { listInviteesRepo, type MeetingRow } from './repository';

const TIME_ZONE = 'Africa/Accra';

/** "Monday 8 December 2026 at 10:00 GMT", or null for an instant meeting. */
export function meetingWhenText(startsAt: Date | null) {
  if (!startsAt) return null;
  const text = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: TIME_ZONE,
  }).format(startsAt);
  return `${text} GMT`;
}

export function meetingJoinUrl(joinCode: string, inviteToken?: string | null) {
  const url = new URL(`/meet/${encodeURIComponent(joinCode)}`, env.APP_BASE_URL);
  if (inviteToken) url.searchParams.set('invite', inviteToken);
  return url.toString();
}

/** Which invitees are new: colleagues by user id, guests by their personal token. */
export type NewInvitees = { userIds: string[]; inviteTokens: string[] };

function pick(invitees: MeetingInviteeItem[], target: NewInvitees) {
  const users = new Set(target.userIds);
  const tokens = new Set(target.inviteTokens);
  return invitees.filter((item) =>
    item.userId
      ? users.has(item.userId)
      : Boolean(item.inviteToken && tokens.has(item.inviteToken)),
  );
}

/** The invite as a meeting card in the host's direct chat with a colleague. */
async function postInviteCard(row: MeetingRow, userId: string, link: string) {
  const thread = await createCommunicationThreadsSvc({
    companyId: row.companyId,
    userId: row.hostUserId,
    threadType: 'direct',
    participantUserIds: [userId],
  });
  await createCommunicationMessagesSvc({
    companyId: row.companyId,
    userId: row.hostUserId,
    threadId: thread.id,
    messageType: 'meeting',
    body: null,
    metadataJson: {
      kind: 'meeting-invite',
      meetingId: row.id,
      title: row.title,
      link,
      startsAt: row.startsAt?.toISOString() ?? null,
      durationMinutes: row.durationMinutes,
      recurrence: row.recurrence,
      callType: row.callType,
      scope: 'direct',
    },
  });
}

/**
 * Tells new invitees about a meeting: colleagues get a meeting card in their chat with the
 * host and a push; everyone with an email address gets an email with their join link. Each
 * channel is best effort: a failure is logged and never undoes the meeting.
 */
export async function sendMeetingInvitations(row: MeetingRow, target: NewInvitees) {
  if (!target.userIds.length && !target.inviteTokens.length) return;
  const invitees = pick(await listInviteesRepo(row.id), target);
  const when = meetingWhenText(row.startsAt);
  const repeats = recurrenceLabel(
    isMeetingRecurrence(row.recurrence) ? row.recurrence : 'none',
    row.startsAt,
  );
  const colleagueIds: string[] = [];
  await Promise.all(
    invitees.map(async (invitee) => {
      const link = meetingJoinUrl(row.joinCode, invitee.isGuest ? invitee.inviteToken : null);
      if (invitee.userId) {
        colleagueIds.push(invitee.userId);
        await postInviteCard(row, invitee.userId, link).catch((error: unknown) =>
          logger.warn('[meetings] invite card not posted', {
            meetingId: row.id,
            error: String(error),
          }),
        );
      }
      if (invitee.email) {
        await sendMeetingInvitationEmail({
          to: invitee.email,
          inviteeName: invitee.name,
          hostName: row.hostName,
          title: row.title,
          when,
          repeats,
          link,
        }).catch((error: unknown) =>
          logger.warn('[meetings] invite email not sent', {
            meetingId: row.id,
            error: String(error),
          }),
        );
      }
    }),
  );
  if (colleagueIds.length) {
    await sendCommunicationPushToUsers({
      companyId: row.companyId,
      userIds: colleagueIds,
      title: `${row.hostName} invited you to a meeting`,
      body: when ? `${row.title} · ${when}` : row.title,
      data: { type: 'meeting-invite', meetingId: row.id, joinCode: row.joinCode },
    });
  }
}
