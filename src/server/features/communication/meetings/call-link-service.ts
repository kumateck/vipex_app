import { BadRequest, Forbidden, NotFound } from '@/server/utils/http-error';
import { canUserAccessCallContextAccessRepo } from '../access/repository';
import { getCommunicationCallByIdRepo } from '../calls/repository';
import { isExpiredCallOffer } from '../calls/status';
import { emitCommunicationCallUpdated } from '../realtime';
import {
  getOpenCallLinkRepo,
  getThreadSummaryRepo,
  openCallLinkRepo,
} from './call-link-repository';
import { newJoinCode } from './codes';
import type { MeetingActor } from './dto';
import { closeMeetingRepo } from './repository';

export type CallGuestLink = { meetingId: string; joinCode: string } | null;

const TERMINAL = new Set(['ended', 'cancelled']);

/** Whether a call can still be joined: not finished and not an expired ring. */
export function isCallJoinable(call: {
  status: string;
  createdAt: string | null;
  channelId: string | null;
}) {
  return !TERMINAL.has(call.status) && !isExpiredCallOffer(call);
}

/** The call, after checking the actor is a member of its group conversation. */
async function requireGroupCall(actor: MeetingActor, callId: string) {
  const call = await getCommunicationCallByIdRepo({ companyId: actor.companyId, id: callId });
  if (!call) throw NotFound('Call not found');
  const allowed = await canUserAccessCallContextAccessRepo({
    companyId: actor.companyId,
    userId: actor.userId,
    threadId: call.threadId,
    channelId: call.channelId,
  });
  if (!allowed) throw Forbidden('You are not in this call’s conversation');
  const thread = call.threadId ? await getThreadSummaryRepo(actor.companyId, call.threadId) : null;
  if (thread?.threadType !== 'group') {
    throw BadRequest('Guest links are only for group calls');
  }
  return { call, thread };
}

export async function getCallGuestLinkSvc(
  actor: MeetingActor & { callId: string },
): Promise<CallGuestLink> {
  await requireGroupCall(actor, actor.callId);
  const link = await getOpenCallLinkRepo(actor.callId);
  return link ? { meetingId: link.id, joinCode: link.joinCode } : null;
}

/** Any group member in the conversation can share a link while the call is going on. */
export async function shareCallGuestLinkSvc(
  actor: MeetingActor & { callId: string },
): Promise<NonNullable<CallGuestLink>> {
  const { call, thread } = await requireGroupCall(actor, actor.callId);
  if (!isCallJoinable(call)) throw BadRequest('This call has ended');
  const open = await getOpenCallLinkRepo(call.id);
  if (open) return { meetingId: open.id, joinCode: open.joinCode };
  const row = await openCallLinkRepo({
    companyId: actor.companyId,
    hostUserId: actor.userId,
    callId: call.id,
    title: thread.title?.trim() || 'Group call',
    callType: call.callType,
    joinCode: newJoinCode(),
  });
  emitCommunicationCallUpdated(actor.companyId, call);
  return { meetingId: row.id, joinCode: row.joinCode };
}

/** Stops the link: the old link no longer works; sharing again makes a new one. */
export async function stopCallGuestLinkSvc(
  actor: MeetingActor & { callId: string },
): Promise<CallGuestLink> {
  const { call } = await requireGroupCall(actor, actor.callId);
  const open = await getOpenCallLinkRepo(call.id);
  if (open) await closeMeetingRepo(open.id, 'ended');
  emitCommunicationCallUpdated(actor.companyId, call);
  return null;
}
