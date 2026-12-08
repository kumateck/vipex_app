import { eq, gte, ilike, lte, or } from 'drizzle-orm';
import { auditLogs } from '@/db/schemas';

export type AuditLogFilters = {
  companyId: string;
  actorUserId?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  action?: string | null;
  from?: string | null;
  to?: string | null;
  search?: string | null;
  signalKeywords?: readonly string[];
};

export function buildAuditLogWhere(params: AuditLogFilters) {
  const where = [eq(auditLogs.companyId, params.companyId)];
  if (params.actorUserId) where.push(eq(auditLogs.actorUserId, params.actorUserId));
  if (params.entityType) where.push(eq(auditLogs.entityType, params.entityType));
  if (params.entityId) where.push(eq(auditLogs.entityId, params.entityId));
  if (params.action) where.push(eq(auditLogs.action, params.action));
  if (params.from) where.push(gte(auditLogs.createdAt, new Date(params.from)));
  if (params.to) where.push(lte(auditLogs.createdAt, new Date(params.to)));
  if (params.search) {
    where.push(
      or(
        ilike(auditLogs.action, `%${params.search}%`),
        ilike(auditLogs.entityType, `%${params.search}%`),
        ilike(auditLogs.message, `%${params.search}%`),
      )!,
    );
  }
  if (params.signalKeywords?.length) {
    where.push(
      buildKeywordCondition([auditLogs.action, auditLogs.message], params.signalKeywords)!,
    );
  }
  return where;
}

export function buildKeywordCondition(
  columns: Array<Parameters<typeof ilike>[0]>,
  keywords: readonly string[],
) {
  const clauses = keywords.flatMap((keyword) =>
    columns.map((column) => ilike(column, `%${keyword}%`)),
  );
  return or(...clauses);
}
