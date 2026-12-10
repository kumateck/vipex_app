import { communicationMessagesApi } from './communication-messages.api';
import type {
  CommunicationCallSession,
  CommunicationEngagementRequest,
  CommunicationEngagementTarget,
  CommunicationLivekitToken,
  CommunicationPresence,
} from './communication.types';

export const communicationCallsApi = communicationMessagesApi.injectEndpoints({
  endpoints: (builder) => ({
    listCommunicationCalls: builder.query<
      CommunicationCallSession[],
      { threadId?: string; channelId?: string; status?: string } | void
    >({
      query: (params) => ({
        url: '/communication/calls',
        params: params ?? undefined,
      }),
      providesTags: [{ type: 'Communication', id: 'CALLS' }],
    }),

    createCommunicationCall: builder.mutation<
      CommunicationCallSession,
      {
        threadId?: string | null;
        channelId?: string | null;
        callType?: 'audio' | 'video';
        livekitRoomName?: string | null;
      }
    >({
      query: (body) => ({
        url: '/communication/calls',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Communication', id: 'CALLS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),

    updateCommunicationCallStatus: builder.mutation<
      CommunicationCallSession,
      { id: string; status: 'pending' | 'ringing' | 'active' | 'ended' | 'cancelled' }
    >({
      query: ({ id, status }) => ({
        url: `/communication/calls/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: [
        { type: 'Communication', id: 'CALLS' },
        { type: 'Communication', id: 'CHANNEL_UNREAD_COUNTS' },
      ],
    }),

    answerCommunicationCall: builder.mutation<
      CommunicationCallSession,
      { id: string; key: string }
    >({
      query: ({ id, key }) => ({
        url: `/communication/calls/${id}/answer`,
        method: 'POST',
        body: { key },
      }),
      invalidatesTags: [{ type: 'Communication', id: 'CALLS' }],
    }),

    startConferenceCall: builder.mutation<
      CommunicationCallSession,
      { userIds: string[]; callType: 'audio' | 'video' }
    >({
      query: (body) => ({ url: '/communication/calls/conference', method: 'POST', body }),
      invalidatesTags: [
        { type: 'Communication', id: 'CALLS' },
        { type: 'Communication', id: 'THREADS' },
      ],
    }),

    declineCommunicationCall: builder.mutation<CommunicationCallSession, { id: string }>({
      query: ({ id }) => ({ url: `/communication/calls/${id}/decline`, method: 'POST' }),
      invalidatesTags: [{ type: 'Communication', id: 'CALLS' }],
    }),

    createCommunicationCallLivekitToken: builder.mutation<
      CommunicationLivekitToken,
      { id: string; answerKey?: string }
    >({
      query: ({ id, answerKey }) => ({
        url: `/communication/calls/${id}/livekit-token`,
        method: 'POST',
        headers: answerKey ? { 'x-communication-answer': answerKey } : undefined,
      }),
    }),

    listCommunicationPresence: builder.query<CommunicationPresence[], void>({
      query: () => ({
        url: '/communication/presence',
      }),
      providesTags: [{ type: 'Communication', id: 'PRESENCE' }],
    }),

    setCommunicationPresence: builder.mutation<
      CommunicationPresence,
      { status: 'online' | 'away' | 'busy' | 'offline' }
    >({
      query: (body) => ({
        url: '/communication/presence',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Communication', id: 'PRESENCE' }],
    }),

    listCommunicationEngagementTargets: builder.query<CommunicationEngagementTarget[], void>({
      query: () => ({
        url: '/communication/engagement-requests/targets',
      }),
      providesTags: [{ type: 'Communication', id: 'ENGAGEMENT_TARGETS' }],
    }),

    listCommunicationEngagementRequests: builder.query<
      CommunicationEngagementRequest[],
      {
        view?: 'incoming' | 'outgoing' | 'all';
        status?: 'pending' | 'approved' | 'declined';
      } | void
    >({
      query: (params) => ({
        url: '/communication/engagement-requests',
        params: params ?? undefined,
      }),
      providesTags: [{ type: 'Communication', id: 'ENGAGEMENT_REQUESTS' }],
    }),

    createCommunicationEngagementRequest: builder.mutation<
      CommunicationEngagementRequest,
      { targetUserId: string; reasonNote?: string | null }
    >({
      query: (body) => ({
        url: '/communication/engagement-requests',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Communication', id: 'ENGAGEMENT_REQUESTS' }],
    }),

    approveCommunicationEngagementRequest: builder.mutation<
      CommunicationEngagementRequest,
      { id: string }
    >({
      query: ({ id }) => ({
        url: `/communication/engagement-requests/${id}/approve`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: [
        { type: 'Communication', id: 'ENGAGEMENT_REQUESTS' },
        { type: 'Communication', id: 'THREADS' },
      ],
    }),

    declineCommunicationEngagementRequest: builder.mutation<
      CommunicationEngagementRequest,
      { id: string }
    >({
      query: ({ id }) => ({
        url: `/communication/engagement-requests/${id}/decline`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: [{ type: 'Communication', id: 'ENGAGEMENT_REQUESTS' }],
    }),
  }),
});
