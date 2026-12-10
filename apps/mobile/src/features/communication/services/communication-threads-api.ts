import { apiRequest } from '@mobile/lib/api';
import type {
  CommunicationMessage,
  CommunicationThread,
  CommunicationUnreadCount,
} from '@mobile/types/communication';

export async function listCommunicationThreads(
  accessToken: string,
  input?: { threadType?: 'direct' | 'group' | 'channel' },
): Promise<CommunicationThread[]> {
  return apiRequest<CommunicationThread[]>({
    path: '/communication/threads',
    token: accessToken,
    query: input?.threadType ? { threadType: input.threadType } : undefined,
  });
}

export async function createCommunicationThread(
  accessToken: string,
  input: {
    threadType: 'direct' | 'group' | 'channel';
    title?: string | null;
    participantUserIds: string[];
    branchId?: string | null;
    locationId?: string | null;
  },
): Promise<CommunicationThread> {
  return apiRequest<CommunicationThread>({
    path: '/communication/threads',
    method: 'POST',
    token: accessToken,
    body: input,
  });
}

export async function listCommunicationMessages(
  accessToken: string,
  input: { threadId: string; limit?: number },
): Promise<CommunicationMessage[]> {
  return apiRequest<CommunicationMessage[]>({
    path: '/communication/messages',
    token: accessToken,
    query: {
      threadId: input.threadId,
      limit: input.limit ?? 100,
    },
  });
}

export async function createCommunicationMessage(
  accessToken: string,
  input: {
    threadId: string;
    body?: string | null;
    messageType?: string | null;
    metadataJson?: Record<string, unknown> | null;
    replyToMessageId?: string | null;
  },
): Promise<CommunicationMessage> {
  return apiRequest<CommunicationMessage>({
    path: '/communication/messages',
    method: 'POST',
    token: accessToken,
    body: input,
  });
}

export async function listCommunicationUnreadCounts(
  accessToken: string,
): Promise<CommunicationUnreadCount[]> {
  return apiRequest<CommunicationUnreadCount[]>({
    path: '/communication/messages/unread-counts',
    token: accessToken,
  });
}

export async function markCommunicationThreadRead(
  accessToken: string,
  input: { threadId: string },
): Promise<{ threadId: string; readAt: string | null }> {
  return apiRequest<{ threadId: string; readAt: string | null }>({
    path: '/communication/messages/read',
    method: 'POST',
    token: accessToken,
    body: input,
  });
}
