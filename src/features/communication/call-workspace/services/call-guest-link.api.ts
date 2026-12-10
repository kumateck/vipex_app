import { api } from '@/services/api';

export type CallGuestLink = { meetingId: string; joinCode: string } | null;

const tag = (callId: string) => ({ type: 'Communication' as const, id: `CALL_LINK:${callId}` });

/** Guest link of a group call: anyone with it joins the call as a guest. */
export const callGuestLinkApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCallGuestLink: builder.query<CallGuestLink, { callId: string }>({
      query: ({ callId }) => ({ url: `/communication/calls/${callId}/guest-link` }),
      providesTags: (_result, _error, { callId }) => [tag(callId)],
    }),
    shareCallGuestLink: builder.mutation<NonNullable<CallGuestLink>, { callId: string }>({
      query: ({ callId }) => ({ url: `/communication/calls/${callId}/guest-link`, method: 'POST' }),
      invalidatesTags: (_result, _error, { callId }) => [tag(callId)],
    }),
    stopCallGuestLink: builder.mutation<CallGuestLink, { callId: string }>({
      query: ({ callId }) => ({
        url: `/communication/calls/${callId}/guest-link`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { callId }) => [tag(callId)],
    }),
  }),
});

export const {
  useGetCallGuestLinkQuery,
  useShareCallGuestLinkMutation,
  useStopCallGuestLinkMutation,
} = callGuestLinkApi;
