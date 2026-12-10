import { apiRequest } from '@mobile/lib/api';
import type {
  CommunicationCallSession,
  CommunicationChannel,
  CommunicationChannelUnreadCount,
  CommunicationVoiceJoin,
} from '@mobile/types/communication';

export async function listCommunicationChannels(
  accessToken: string,
  input?: { channelType?: 'text' | 'voice'; includeArchived?: boolean },
): Promise<CommunicationChannel[]> {
  return apiRequest<CommunicationChannel[]>({
    path: '/communication/channels',
    token: accessToken,
    query: input
      ? {
          channelType: input.channelType,
          includeArchived: input.includeArchived,
        }
      : undefined,
  });
}

export async function createCommunicationChannel(
  accessToken: string,
  input: {
    name: string;
    description?: string | null;
    branchId?: string | null;
    locationId?: string | null;
    channelType?: 'text' | 'voice';
    visibility?: 'public' | 'private';
    participantUserIds?: string[];
    isCallEnabled?: boolean;
    isAnnouncementOnly?: boolean;
    maxParticipants?: number | null;
  },
): Promise<CommunicationChannel> {
  return apiRequest<CommunicationChannel>({
    path: '/communication/channels',
    method: 'POST',
    token: accessToken,
    body: input,
  });
}

export async function updateCommunicationChannel(
  accessToken: string,
  input: {
    id: string;
    name?: string | null;
    description?: string | null;
    isArchived?: boolean;
    isCallEnabled?: boolean;
    isAnnouncementOnly?: boolean;
    maxParticipants?: number | null;
  },
): Promise<CommunicationChannel> {
  const { id, ...body } = input;
  return apiRequest<CommunicationChannel>({
    path: `/communication/channels/${id}`,
    method: 'PATCH',
    token: accessToken,
    body,
  });
}

export async function addCommunicationChannelParticipants(
  accessToken: string,
  input: { id: string; participantUserIds: string[] },
): Promise<CommunicationChannel> {
  return apiRequest<CommunicationChannel>({
    path: `/communication/channels/${input.id}/participants`,
    method: 'POST',
    token: accessToken,
    body: { participantUserIds: input.participantUserIds },
  });
}

export async function removeCommunicationChannelParticipant(
  accessToken: string,
  input: { id: string; userId: string },
): Promise<CommunicationChannel> {
  return apiRequest<CommunicationChannel>({
    path: `/communication/channels/${input.id}/participants/${input.userId}`,
    method: 'DELETE',
    token: accessToken,
  });
}

export async function listCommunicationChannelUnreadCounts(
  accessToken: string,
  input?: { channelType?: 'text' | 'voice' },
): Promise<CommunicationChannelUnreadCount[]> {
  return apiRequest<CommunicationChannelUnreadCount[]>({
    path: '/communication/channels/unread-counts',
    token: accessToken,
    query: {
      channelType: input?.channelType,
    },
  });
}

export async function markCommunicationChannelRead(
  accessToken: string,
  input: { id: string },
): Promise<{ channelId: string; readAt: string | null }> {
  return apiRequest<{ channelId: string; readAt: string | null }>({
    path: `/communication/channels/${input.id}/read`,
    method: 'POST',
    token: accessToken,
  });
}

export async function listCommunicationCalls(
  accessToken: string,
  input?: { status?: string; channelId?: string; threadId?: string },
): Promise<CommunicationCallSession[]> {
  return apiRequest<CommunicationCallSession[]>({
    path: '/communication/calls',
    token: accessToken,
    query: {
      status: input?.status,
      channelId: input?.channelId,
      threadId: input?.threadId,
    },
  });
}

export async function joinCommunicationVoiceChannel(
  accessToken: string,
  input: { channelId: string },
): Promise<CommunicationVoiceJoin> {
  return apiRequest<CommunicationVoiceJoin>({
    path: `/communication/calls/voice/${input.channelId}/join`,
    method: 'POST',
    token: accessToken,
  });
}
