import { auditEntityLabel } from './entity-label';
import { and, count, desc, eq, ilike } from 'drizzle-orm';
import { db } from '@/db/config';
import { auditLogs, users } from '@/db/schemas';
import { buildAuditLogWhere, buildKeywordCondition } from './audit-log-filters';
import type { AuditLogRow } from './repository';
import { ensureAuditStorageReady } from './storage';

export type AuditAnalyticsParams = {
  companyId: string;
  from?: string | null;
  to?: string | null;
};

export type AuditAnalyticsSummary = {
  totalEvents: number;
  suspiciousActions: number;
  deletedActions: number;
  rolePermissionChanges: number;
  moduleChanges: number;
  securitySignals: number;
  recentHighRiskEvents: AuditLogRow[];
  recentTechEvents: AuditLogRow[];
};

export async function getAuditAnalyticsRepo(
  p: AuditAnalyticsParams,
): Promise<AuditAnalyticsSummary> {
  const enabled = await ensureAuditStorageReady();
  if (!enabled) {
    return {
      totalEvents: 0,
      suspiciousActions: 0,
      deletedActions: 0,
      rolePermissionChanges: 0,
      moduleChanges: 0,
      securitySignals: 0,
      recentHighRiskEvents: [],
      recentTechEvents: [],
    };
  }

  const baseWhere = buildAuditLogWhere({
    companyId: p.companyId,
    from: p.from ?? null,
    to: p.to ?? null,
  });

  const suspiciousCondition = buildKeywordCondition(
    [auditLogs.action, auditLogs.message],
    ['suspicious', 'override', 'failed', 'reject'],
  );
  const deletedCondition = ilike(auditLogs.action, '%delete%');
  const rolePermissionCondition = buildKeywordCondition(
    [auditLogs.entityType, auditLogs.action, auditLogs.message],
    ['role', 'permission', 'rbac'],
  );
  const moduleCondition = buildKeywordCondition(
    [auditLogs.entityType, auditLogs.action, auditLogs.message],
    ['module', 'companymodule'],
  );
  const securityCondition = buildKeywordCondition(
    [auditLogs.action, auditLogs.message],
    ['login', 'password', 'token', 'unauthorized', 'forbidden'],
  );
  const highRiskCondition = buildKeywordCondition(
    [auditLogs.action, auditLogs.message],
    ['delete', 'override', 'reject', 'suspicious'],
  );
  const techEventCondition = buildKeywordCondition(
    [auditLogs.entityType, auditLogs.action, auditLogs.message],
    ['role', 'permission', 'module', 'user'],
  );

  const [
    totalEventsResult,
    suspiciousActionsResult,
    deletedActionsResult,
    rolePermissionChangesResult,
    moduleChangesResult,
    securitySignalsResult,
    recentHighRiskEvents,
    recentTechEvents,
  ] = await Promise.all([
    db
      .select({ c: count() })
      .from(auditLogs)
      .where(and(...baseWhere)),
    db
      .select({ c: count() })
      .from(auditLogs)
      .where(and(...baseWhere, suspiciousCondition!)),
    db
      .select({ c: count() })
      .from(auditLogs)
      .where(and(...baseWhere, deletedCondition)),
    db
      .select({ c: count() })
      .from(auditLogs)
      .where(and(...baseWhere, rolePermissionCondition!)),
    db
      .select({ c: count() })
      .from(auditLogs)
      .where(and(...baseWhere, moduleCondition!)),
    db
      .select({ c: count() })
      .from(auditLogs)
      .where(and(...baseWhere, securityCondition!)),
    db
      .select({
        id: auditLogs.id,
        companyId: auditLogs.companyId,
        actorUserId: auditLogs.actorUserId,
        actorUserName: users.fullname,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        entityLabel: auditEntityLabel,
        action: auditLogs.action,
        message: auditLogs.message,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(
        users,
        and(eq(users.id, auditLogs.actorUserId), eq(users.companyId, auditLogs.companyId)),
      )
      .where(and(...baseWhere, highRiskCondition!))
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .limit(8),
    db
      .select({
        id: auditLogs.id,
        companyId: auditLogs.companyId,
        actorUserId: auditLogs.actorUserId,
        actorUserName: users.fullname,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        entityLabel: auditEntityLabel,
        action: auditLogs.action,
        message: auditLogs.message,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(
        users,
        and(eq(users.id, auditLogs.actorUserId), eq(users.companyId, auditLogs.companyId)),
      )
      .where(and(...baseWhere, techEventCondition!))
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .limit(8),
  ]);

  const countValue = (value: { c: unknown }[] | undefined) =>
    Number((value?.[0]?.c as bigint) ?? 0n);

  return {
    totalEvents: countValue(totalEventsResult),
    suspiciousActions: countValue(suspiciousActionsResult),
    deletedActions: countValue(deletedActionsResult),
    rolePermissionChanges: countValue(rolePermissionChangesResult),
    moduleChanges: countValue(moduleChangesResult),
    securitySignals: countValue(securitySignalsResult),
    recentHighRiskEvents,
    recentTechEvents,
  };
}
