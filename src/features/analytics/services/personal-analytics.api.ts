import { api } from '@/services/api';
import type { PersonalAnalyticsQuery, PersonalAnalyticsReport } from '@/shared/reporting';

/** `viewerKey` keeps one user's cached figures from being shown to another on a shared device. */
type ScopedQuery = PersonalAnalyticsQuery & { viewerKey: string };

const personalAnalyticsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getPersonalAnalytics: builder.query<PersonalAnalyticsReport, ScopedQuery>({
      query: ({ viewerKey: _viewerKey, ...params }) => ({
        url: '/reports/personal-analytics',
        params,
      }),
    }),
  }),
});

export const { useGetPersonalAnalyticsQuery } = personalAnalyticsApi;
