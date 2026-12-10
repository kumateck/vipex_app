import { communicationCallsApi } from './communication-calls.api';
import type { CommunicationChannel, CommunicationVoiceJoin } from './communication.types';

export const communicationApi = communicationCallsApi.injectEndpoints({
  endpoints: (builder) => ({
    listCommunicationChannels: builder.query<
      CommunicationChannel[],
      { channelType?: 'text' | 'voice'; includeArchived?: boolean } | void
    >({
      query: (params) => ({
        url: '/communication/channels',
        params: params ?? undefined,
      }),
      providesTags: [{ type: 'Communication', id: 'CHANNELS' }],
    }),

    getCommunicationChannelById: builder.query<CommunicationChannel, { id: string }>({
      query: ({ id }) => ({
        url: `/communication/channels/${id}`,
      }),
      providesTags: (_result, _error, { id }) => [
        { type: 'Communication', id: 'CHANNELS' },
        { type: 'Communication', id: `CHANNEL:${id}` },
      ],
    }),

    createCommunicationChannel: builder.mutation<
      CommunicationChannel,
      {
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
      }
    >({
      query: (body) => ({
        url: '/communication/channels',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Communication', id: 'CHANNELS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),

    updateCommunicationChannel: builder.mutation<
      CommunicationChannel,
      {
        id: string;
        name?: string | null;
        description?: string | null;
        isArchived?: boolean;
        isCallEnabled?: boolean;
        isAnnouncementOnly?: boolean;
        maxParticipants?: number | null;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/communication/channels/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: [
        { type: 'Communication', id: 'CHANNELS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),

    addCommunicationChannelParticipants: builder.mutation<
      CommunicationChannel,
      { id: string; participantUserIds: string[] }
    >({
      query: ({ id, participantUserIds }) => ({
        url: `/communication/channels/${id}/participants`,
        method: 'POST',
        body: { participantUserIds },
      }),
      invalidatesTags: [
        { type: 'Communication', id: 'CHANNELS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),

    removeCommunicationChannelParticipant: builder.mutation<
      CommunicationChannel,
      { id: string; userId: string }
    >({
      query: ({ id, userId }) => ({
        url: `/communication/channels/${id}/participants/${userId}`,
        method: 'DELETE',
      }),
      invalidatesTags: [
        { type: 'Communication', id: 'CHANNELS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),

    joinVoiceChannel: builder.mutation<CommunicationVoiceJoin, { channelId: string }>({
      query: ({ channelId }) => ({
        url: `/communication/calls/voice/${channelId}/join`,
        method: 'POST',
      }),
      invalidatesTags: [
        { type: 'Communication', id: 'CALLS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),
  }),
});

export type * from './communication.types';

export const {
  useListCommunicationThreadsQuery,
  useCreateCommunicationThreadMutation,
  useListCommunicationMessagesQuery,
  useListCommunicationMeetingsQuery,
  useCreateCommunicationMessageMutation,
  useUpdateCommunicationMessageMutation,
  useDeleteCommunicationMessageMutation,
  useToggleCommunicationMessageFlagMutation,
  useToggleCommunicationMessageReactionMutation,
  useListCommunicationUnreadCountsQuery,
  useMarkCommunicationThreadReadMutation,
  useListCommunicationChannelUnreadCountsQuery,
  useMarkCommunicationChannelReadMutation,
  useListCommunicationCallsQuery,
  useCreateCommunicationCallMutation,
  useUpdateCommunicationCallStatusMutation,
  useCreateCommunicationCallLivekitTokenMutation,
  useAnswerCommunicationCallMutation,
  useDeclineCommunicationCallMutation,
  useStartConferenceCallMutation,
  useListCommunicationPresenceQuery,
  useSetCommunicationPresenceMutation,
  useListCommunicationEngagementTargetsQuery,
  useListCommunicationEngagementRequestsQuery,
  useCreateCommunicationEngagementRequestMutation,
  useApproveCommunicationEngagementRequestMutation,
  useDeclineCommunicationEngagementRequestMutation,
  useListCommunicationChannelsQuery,
  useGetCommunicationChannelByIdQuery,
  useCreateCommunicationChannelMutation,
  useUpdateCommunicationChannelMutation,
  useAddCommunicationChannelParticipantsMutation,
  useRemoveCommunicationChannelParticipantMutation,
  useJoinVoiceChannelMutation,
} = communicationApi;
