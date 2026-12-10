import { api } from '@/services/api';

/** Response of `GET /reports/catalog/<key>`. */
export interface CatalogReportResponse {
  generatedAt: string;
  /** More rows matched than `rowLimit`; only the first `rowLimit` are here. */
  truncated: boolean;
  rowLimit: number;
  rows: Record<string, unknown>[];
}

export interface CatalogReportParams {
  key: string;
  params: Record<string, string>;
}

export const reportCatalogApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCatalogReport: builder.query<CatalogReportResponse, CatalogReportParams>({
      query: ({ key, params }) => ({ url: `/reports/catalog/${key}`, params }),
    }),
  }),
});

export const { useGetCatalogReportQuery } = reportCatalogApi;
