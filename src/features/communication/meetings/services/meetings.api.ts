import { api } from '@/services/api';
import type {
  Meeting,
  MeetingCreateBody,
  MeetingDetail,
  MeetingJoinResult,
  MeetingLobbyRequest,
  MeetingPublicSummary,
  MeetingUpdateBody,
} from '../types/meeting.types';

const LIST = { type: 'Communication' as const, id: 'MEETINGS' };
const one = (id: string) => ({ type: 'Communication' as const, id: `MEETING:${id}` });
const lobby = (id: string) => ({ type: 'Communication' as const, id: `MEETING_LOBBY:${id}` });

export const meetingsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listMeetings: builder.query<Meeting[], { scope: 'upcoming' | 'past' }>({
      query: (params) => ({ url: '/communication/meetings', params }),
      providesTags: [LIST],
    }),
    getMeeting: builder.query<MeetingDetail, { id: string }>({
      query: ({ id }) => ({ url: `/communication/meetings/${id}` }),
      providesTags: (_result, _error, { id }) => [one(id)],
    }),
    createMeeting: builder.mutation<MeetingDetail, MeetingCreateBody>({
      query: (body) => ({ url: '/communication/meetings', method: 'POST', body }),
      invalidatesTags: [LIST],
    }),
    updateMeeting: builder.mutation<MeetingDetail, { id: string; body: MeetingUpdateBody }>({
      query: ({ id, body }) => ({ url: `/communication/meetings/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_result, _error, { id }) => [LIST, one(id)],
    }),
    closeMeeting: builder.mutation<MeetingDetail, { id: string; action: 'cancel' | 'end' }>({
      query: ({ id, action }) => ({
        url: `/communication/meetings/${id}/${action}`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { id }) => [LIST, one(id)],
    }),
    listMeetingLobby: builder.query<MeetingLobbyRequest[], { id: string }>({
      query: ({ id }) => ({ url: `/communication/meetings/${id}/lobby` }),
      providesTags: (_result, _error, { id }) => [lobby(id)],
    }),
    decideMeetingLobby: builder.mutation<
      MeetingLobbyRequest[],
      { id: string; requestId: string; decision: 'admitted' | 'declined' }
    >({
      query: ({ id, requestId, decision }) => ({
        url: `/communication/meetings/${id}/lobby/${requestId}`,
        method: 'POST',
        body: { decision },
      }),
      invalidatesTags: (_result, _error, { id }) => [lobby(id)],
    }),
    getMeetingSummary: builder.query<MeetingPublicSummary, { code: string }>({
      query: ({ code }) => ({ url: `/communication/meetings/public/${code}` }),
    }),
    joinMeetingAsUser: builder.mutation<MeetingJoinResult, { code: string; askAgain?: boolean }>({
      query: ({ code, askAgain }) => ({
        url: `/communication/meetings/join/${code}`,
        method: 'POST',
        body: { askAgain: askAgain ?? false },
      }),
    }),
    joinMeetingAsGuest: builder.mutation<
      MeetingJoinResult,
      {
        code: string;
        name: string;
        inviteToken: string | null;
        requestKey: string | null;
        askAgain?: boolean;
      }
    >({
      query: ({ code, ...body }) => ({
        url: `/communication/meetings/public/${code}/join`,
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useListMeetingsQuery,
  useGetMeetingQuery,
  useCreateMeetingMutation,
  useUpdateMeetingMutation,
  useCloseMeetingMutation,
  useListMeetingLobbyQuery,
  useDecideMeetingLobbyMutation,
  useGetMeetingSummaryQuery,
  useJoinMeetingAsUserMutation,
  useJoinMeetingAsGuestMutation,
} = meetingsApi;
