import { api } from '@/services/api';
import type { AuditEvidenceQuery, AuditEvidenceResponse } from '../types/audit-evidence.types';
import { auditEvidenceReport } from '../utils/audit-evidence-reports';

type ScopedQuery = AuditEvidenceQuery & { viewerKey: string };

function request({ report, flag, viewerKey: _viewerKey, ...params }: ScopedQuery) {
  const def = auditEvidenceReport(report);
  return {
    url: `/reports/audit${def.path}`,
    params: { ...params, ...(def.flag && flag ? { [def.flag.name]: true } : {}) },
  };
}

const auditEvidenceApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getAuditEvidence: builder.query<AuditEvidenceResponse, ScopedQuery>({
      query: (query) => request(query),
      keepUnusedDataFor: 0,
    }),
    /** The server-built CSV of the whole filtered period (up to 5,000 rows). */
    exportAuditEvidence: builder.mutation<Blob, ScopedQuery>({
      query: ({ page: _page, pageSize: _pageSize, ...query }) => {
        const { url, params } = request(query);
        return {
          url,
          params: { ...params, format: 'csv' },
          responseHandler: async (response) => (response.ok ? response.blob() : response.json()),
        };
      },
    }),
  }),
});

export const { useGetAuditEvidenceQuery, useExportAuditEvidenceMutation } = auditEvidenceApi;
