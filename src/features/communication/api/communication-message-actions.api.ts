import { api } from '@/services/api';
import type { CommunicationMessage } from './communication.types';

export type CommunicationMessageFlag = 'pinnedByUserIds' | 'starredByUserIds';

/** How far another member has read: messages created at or before this time are read. */
export type CommunicationThreadReadPosition = {
  userId: string;
  lastReadMessageAt: string | null;
};

const messagesTag = (threadId: string) => ({
  type: 'Communication' as const,
  id: `MESSAGES:${threadId}`,
});

export const communicationMessageActionsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listCommunicationFlaggedMessages: builder.query<
      CommunicationMessage[],
      { threadId: string; flag: CommunicationMessageFlag }
    >({
      query: (params) => ({ url: '/communication/messages/flagged', params }),
      providesTags: (_result, _error, { threadId }) => [messagesTag(threadId)],
    }),

    listCommunicationThreadReadState: builder.query<
      CommunicationThreadReadPosition[],
      { threadId: string }
    >({
      query: (params) => ({ url: '/communication/messages/read-state', params }),
      providesTags: (_result, _error, { threadId }) => [
        { type: 'Communication', id: `READ_STATE:${threadId}` },
      ],
    }),

    forwardCommunicationMessage: builder.mutation<
      CommunicationMessage[],
      { id: string; threadIds: string[] }
    >({
      query: ({ id, threadIds }) => ({
        url: `/communication/messages/${id}/forward`,
        method: 'POST',
        body: { threadIds },
      }),
      invalidatesTags: (_result, _error, { threadIds }) => [
        ...threadIds.map(messagesTag),
        { type: 'Communication', id: 'THREADS' },
        { type: 'Communication', id: 'UNREAD_COUNTS' },
      ],
    }),
  }),
});

export const {
  useListCommunicationFlaggedMessagesQuery,
  useListCommunicationThreadReadStateQuery,
  useForwardCommunicationMessageMutation,
} = communicationMessageActionsApi;
