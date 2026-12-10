import { api } from '@/services/api';
import type { MessageReport, ReportReason } from '../types/moderation.types';

const QUEUE = { type: 'Communication' as const, id: 'MESSAGE_REPORTS' };

export const moderationApi = api.injectEndpoints({
  endpoints: (builder) => ({
    reportMessage: builder.mutation<
      { id: string },
      { messageId: string; reason: ReportReason; note?: string | null }
    >({
      query: (body) => ({ url: '/communication/moderation/reports', method: 'POST', body }),
      invalidatesTags: [QUEUE],
    }),
    listMessageReports: builder.query<MessageReport[], { scope: 'open' | 'closed' }>({
      query: (params) => ({ url: '/communication/moderation/reports', params }),
      providesTags: [QUEUE],
    }),
    dismissMessageReport: builder.mutation<{ ok: boolean }, { id: string }>({
      query: ({ id }) => ({
        url: `/communication/moderation/reports/${id}/dismiss`,
        method: 'POST',
      }),
      invalidatesTags: [QUEUE],
    }),
    removeReportedMessage: builder.mutation<{ ok: boolean }, { id: string }>({
      query: ({ id }) => ({
        url: `/communication/moderation/reports/${id}/remove-message`,
        method: 'POST',
      }),
      invalidatesTags: [QUEUE, { type: 'Communication', id: 'THREADS' }],
    }),
  }),
});

export const {
  useReportMessageMutation,
  useListMessageReportsQuery,
  useDismissMessageReportMutation,
  useRemoveReportedMessageMutation,
} = moderationApi;
