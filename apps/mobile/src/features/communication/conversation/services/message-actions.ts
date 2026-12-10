import { apiRequest } from '@mobile/lib/api';
import type { CommunicationMessage } from '@mobile/types/communication';
import type { MessageFlag, ReadState, ReportReason } from '../types/conversation.types';

const base = '/communication/messages';

export function editMessage(token: string, id: string, body: string) {
  return apiRequest<CommunicationMessage>({
    path: `${base}/${id}`,
    method: 'PATCH',
    token,
    body: { body },
  });
}

export function deleteMessage(token: string, id: string) {
  return apiRequest<unknown>({ path: `${base}/${id}`, method: 'DELETE', token });
}

export function toggleReaction(token: string, id: string, emoji: string, enabled: boolean) {
  return apiRequest<CommunicationMessage>({
    path: `${base}/${id}/reactions`,
    method: 'POST',
    token,
    body: { emoji, enabled },
  });
}

export function toggleFlag(token: string, id: string, flag: MessageFlag, enabled: boolean) {
  return apiRequest<CommunicationMessage>({
    path: `${base}/${id}/flags`,
    method: 'POST',
    token,
    body: { flag, enabled },
  });
}

export function reportMessage(
  token: string,
  input: { messageId: string; reason: ReportReason; note: string | null },
) {
  return apiRequest<unknown>({
    path: '/communication/moderation/reports',
    method: 'POST',
    token,
    body: input,
  });
}

export function listReadState(token: string, threadId: string) {
  return apiRequest<ReadState[]>({ path: `${base}/read-state`, token, query: { threadId } });
}

/** Copies one message into each target conversation (up to ten). */
export function forwardMessage(token: string, id: string, threadIds: string[]) {
  return apiRequest<unknown>({
    path: `${base}/${id}/forward`,
    method: 'POST',
    token,
    body: { threadIds },
  });
}
