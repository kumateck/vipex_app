import { api } from '@/services/api';
import type { MyDailySalesReport } from '@/shared/reporting';

const salesApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMyDailySales: builder.query<MyDailySalesReport, { date: string; viewerKey: string }>({
      query: ({ date }) => ({ url: '/cashiers/my-daily-sales', params: { date } }),
      keepUnusedDataFor: 0,
    }),
  }),
});

export const { useGetMyDailySalesQuery } = salesApi;
