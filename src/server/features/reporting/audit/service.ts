import { listAuditLogsSvc } from '@/server/features/audit/service';
import { ensureAuditStorageReady } from '@/server/features/audit/storage';
import { BadRequest, Forbidden, ServiceUnavailable } from '@/server/utils/http-error';
import { buildPaginationMeta, normalizePagination } from '@/server/utils/pagination';
import type { AuditReportQuery } from './schemas';

type AuditReport = 'user' | 'module' | 'entity' | 'suspicious' | 'deleted' | 'roles';

const suspiciousSignals = ['override', 'reject', 'failed', 'delete', 'suspicious'];

export async function getAuditReport(
  companyId: string | null | undefined,
  report: AuditReport,
  query: AuditReportQuery,
) {
  if (!companyId) throw Forbidden('Authenticated user company context is missing');
  if (query.from && query.to && Date.parse(query.from) > Date.parse(query.to)) {
    throw BadRequest('from must be on or before to');
  }
  if (!(await ensureAuditStorageReady())) throw ServiceUnavailable('Audit storage is unavailable');

  const { page, pageSize, offset } = normalizePagination(query);
  const { data, totalRecords } = await listAuditLogsSvc({
    companyId,
    limit: pageSize,
    offset,
    from: query.from,
    to: query.to,
    actorUserId: query.actorUserId,
    entityType: report === 'deleted' ? 'parcel' : report === 'roles' ? 'role' : query.entityType,
    entityId: query.entityId,
    action: report === 'deleted' ? 'PARCEL_SOFT_DELETED' : query.action,
    search: query.search?.trim(),
    signalKeywords:
      report === 'suspicious' ? (query.signal ? [query.signal] : suspiciousSignals) : undefined,
  });
  const meta = buildPaginationMeta({ page, pageSize, totalRecords });

  return {
    data: data.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
    meta: { ...meta, page, hasPreviousPage: page > 1 },
  };
}
