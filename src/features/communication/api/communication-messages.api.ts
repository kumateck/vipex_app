import { api } from '@/services/api';
import type {
  CommunicationChannelUnreadCount,
  CommunicationMeeting,
  CommunicationMessage,
  CommunicationThread,
  CommunicationUnreadCount,
} from './communication.types';

export const communicationMessagesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listCommunicationThreads: builder.query<
      CommunicationThread[],
      {
        threadType?: 'direct' | 'group' | 'channel' | 'conference';
        /** Also return conference call threads, which are hidden from chat lists. */
        include?: 'conference';
      } | void
    >({
      query: (params) => ({
        url: '/communication/threads',
        params: params ?? undefined,
      }),
      providesTags: [{ type: 'Communication', id: 'THREADS' }],
    }),

    createCommunicationThread: builder.mutation<
      CommunicationThread,
      {
        threadType: 'direct' | 'group' | 'channel';
        title?: string | null;
        description?: string | null;
        photo?: string | null;
        participantUserIds: string[];
        branchId?: string | null;
        locationId?: string | null;
      }
    >({
      query: (body) => ({
        url: '/communication/threads',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Communication', id: 'THREADS' }],
    }),

    listCommunicationMessages: builder.query<
      CommunicationMessage[],
      { threadId: string; limit?: number; includeDeleted?: boolean }
    >({
      query: (params) => ({
        url: '/communication/messages',
        params,
      }),
      providesTags: (_result, _error, { threadId }) => [
        { type: 'Communication', id: `MESSAGES:${threadId}` },
      ],
    }),

    listCommunicationMeetings: builder.query<
      CommunicationMeeting[],
      { threadId?: string; from?: string; to?: string; limit?: number } | void
    >({
      query: (params) => ({
        url: '/communication/messages/meetings',
        params: params ?? undefined,
      }),
      providesTags: [{ type: 'Communication', id: 'MEETINGS' }],
    }),

    createCommunicationMessage: builder.mutation<
      CommunicationMessage,
      {
        threadId: string;
        body?: string | null;
        messageType?: string | null;
        metadataJson?: Record<string, unknown> | null;
        replyToMessageId?: string | null;
        clientMessageId?: string;
      }
    >({
      query: (body) => ({
        url: '/communication/messages',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { threadId }) => [
        { type: 'Communication', id: `MESSAGES:${threadId}` },
        { type: 'Communication', id: 'UNREAD_COUNTS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),

    updateCommunicationMessage: builder.mutation<
      CommunicationMessage,
      {
        id: string;
        threadId: string;
        body?: string | null;
        metadataJson?: Record<string, unknown> | null;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/communication/messages/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { threadId }) => [
        { type: 'Communication', id: `MESSAGES:${threadId}` },
        { type: 'Communication', id: 'UNREAD_COUNTS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),

    deleteCommunicationMessage: builder.mutation<
      CommunicationMessage,
      { id: string; threadId: string }
    >({
      query: ({ id }) => ({
        url: `/communication/messages/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { threadId }) => [
        { type: 'Communication', id: `MESSAGES:${threadId}` },
        { type: 'Communication', id: 'UNREAD_COUNTS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),

    toggleCommunicationMessageFlag: builder.mutation<
      CommunicationMessage,
      {
        id: string;
        threadId: string;
        flag: 'pinnedByUserIds' | 'starredByUserIds';
        enabled: boolean;
      }
    >({
      query: ({ id, flag, enabled }) => ({
        url: `/communication/messages/${id}/flags`,
        method: 'POST',
        body: { flag, enabled },
      }),
      invalidatesTags: (_result, _error, { threadId }) => [
        { type: 'Communication', id: `MESSAGES:${threadId}` },
        { type: 'Communication', id: 'UNREAD_COUNTS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),

    toggleCommunicationMessageReaction: builder.mutation<
      CommunicationMessage,
      {
        id: string;
        threadId: string;
        emoji: string;
        enabled?: boolean;
      }
    >({
      query: ({ id, emoji, enabled }) => ({
        url: `/communication/messages/${id}/reactions`,
        method: 'POST',
        body: { emoji, enabled },
      }),
      invalidatesTags: (_result, _error, { threadId }) => [
        { type: 'Communication', id: `MESSAGES:${threadId}` },
        { type: 'Communication', id: 'UNREAD_COUNTS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),

    listCommunicationUnreadCounts: builder.query<CommunicationUnreadCount[], void>({
      query: () => ({
        url: '/communication/messages/unread-counts',
      }),
      providesTags: [{ type: 'Communication', id: 'UNREAD_COUNTS' }],
    }),

    markCommunicationThreadRead: builder.mutation<
      { threadId: string; readAt: string | null },
      { threadId: string }
    >({
      query: (body) => ({
        url: '/communication/messages/read',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Communication', id: 'UNREAD_COUNTS' }],
    }),

    listCommunicationChannelUnreadCounts: builder.query<
      CommunicationChannelUnreadCount[],
      { channelType?: 'text' | 'voice' } | void
    >({
      query: (params) => ({
        url: '/communication/channels/unread-counts',
        params: params ?? undefined,
      }),
      providesTags: [{ type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' }],
    }),

    markCommunicationChannelRead: builder.mutation<
      { channelId: string; readAt: string | null },
      { id: string }
    >({
      query: ({ id }) => ({
        url: `/communication/channels/${id}/read`,
        method: 'POST',
      }),
      invalidatesTags: [{ type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' }],
    }),
  }),
});
