import { apiRequest } from '@mobile/lib/api';
import { listMobileUserOptions } from '@mobile/features/communication/services';
import type { CommunicationThread } from '@mobile/types/communication';
import { callContextFor } from '../utils/call-context';
import type { CallSession, CallStatus, CallToken, CallType } from '../types/call.types';
import type { ConferenceInvitee } from '../types/conference.types';

const base = '/communication/calls';

export function startCall(token: string, input: { threadId: string; callType: CallType }) {
  return apiRequest<CallSession>({ path: base, method: 'POST', token, body: input });
}

/** Claims a direct call for this device. The same key unlocks the media token. */
export function answerCall(token: string, id: string, key: string) {
  return apiRequest<CallSession>({
    path: `${base}/${id}/answer`,
    method: 'POST',
    token,
    body: { key },
  });
}

export function declineCall(token: string, id: string) {
  return apiRequest<CallSession>({ path: `${base}/${id}/decline`, method: 'POST', token });
}

export function getCallToken(token: string, id: string, answerKey?: string | null) {
  return apiRequest<CallToken>({
    path: `${base}/${id}/livekit-token`,
    method: 'POST',
    token,
    headers: answerKey ? { 'x-communication-answer': answerKey } : undefined,
  });
}

export function updateCallStatus(token: string, id: string, status: CallStatus) {
  return apiRequest<CallSession>({
    path: `${base}/${id}/status`,
    method: 'PATCH',
    token,
    body: { status },
  });
}

export function listCalls(token: string, input: { threadId?: string; status?: string } = {}) {
  return apiRequest<CallSession[]>({ path: base, token, query: input });
}

/** Rings several colleagues together without a group chat. */
export function startConferenceCall(
  token: string,
  input: { userIds: string[]; callType: CallType },
) {
  return apiRequest<CallSession>({
    path: `${base}/conference`,
    method: 'POST',
    token,
    body: input,
  });
}

export function listConferenceInvitees(token: string) {
  return apiRequest<ConferenceInvitee[]>({ path: '/communication/groups/invitees', token });
}

export function listRingingCalls(token: string) {
  return apiRequest<CallSession[]>({ path: base, token, query: { status: 'ringing' } });
}

/** The call card in the chat, the same message the web app posts when a call starts. */
export function postCallMessage(token: string, call: CallSession, scope: 'direct' | 'group') {
  return apiRequest<unknown>({
    path: '/communication/messages',
    method: 'POST',
    token,
    body: {
      threadId: call.threadId,
      messageType: 'call',
      body: null,
      metadataJson: {
        callId: call.id,
        status: call.status,
        callType: call.callType,
        scope,
        startedAt: call.startedAt ?? call.createdAt,
      },
    },
  });
}

/** Chats including conference threads (left out of chat lists), so calls can be named. */
export function listThreadsWithConferences(token: string) {
  return apiRequest<CommunicationThread[]>({
    path: '/communication/threads',
    token,
    query: { include: 'conference' },
  });
}

/** Names an incoming call: loads the chats and people once per call. */
export async function loadCallContext(token: string, call: CallSession) {
  const [threads, users] = await Promise.all([
    listThreadsWithConferences(token),
    listMobileUserOptions(token),
  ]);
  return callContextFor(call, threads, new Map(users.map((user) => [user.id, user])));
}
