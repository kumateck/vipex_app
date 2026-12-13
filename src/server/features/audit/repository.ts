import { auditEntityLabel } from './entity-label';
import { and, asc, count, desc, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { auditLogs, users } from '@/db/schemas';
import type { SortField } from '@/server/types/pagination.types';
import { buildAuditLogWhere, type AuditLogFilters } from './audit-log-filters';
import { ensureAuditStorageReady } from './storage';

export type AuditLogRow = {
  id: string;
  companyId: string;
  actorUserId: string | null;
  actorUserName: string | null;
  entityType: string;
  entityId: string | null;
  entityLabel: string | null;
  action: string;
  message: string | null;
  metadata: unknown;
  createdAt: Date;
};

export type ListAuditLogsParams = AuditLogFilters & {
  limit: number;
  offset: number;
  sort?: SortField[] | null;
};

export async function createAuditLogRepo(
  values: typeof auditLogs.$inferInsert,
): Promise<{ id: string }> {
  const enabled = await ensureAuditStorageReady();
  if (!enabled) return { id: 'audit-unavailable' };
  const [row] = await db.insert(auditLogs).values(values).returning({ id: auditLogs.id });
  return row!;
}

export async function listAuditLogsRepo(
  p: ListAuditLogsParams,
): Promise<{ data: AuditLogRow[]; totalRecords: number }> {
  const enabled = await ensureAuditStorageReady();
  if (!enabled) return { data: [], totalRecords: 0 };

  const where = buildAuditLogWhere(p);

  const sort = p.sort ?? [];
  const orderBy = sort.length
    ? sort
        .map((s) => {
          if (s.field === 'createdAt') {
            return s.direction === 'desc' ? desc(auditLogs.createdAt) : asc(auditLogs.createdAt);
          }
          if (s.field === 'action') {
            return s.direction === 'desc' ? desc(auditLogs.action) : asc(auditLogs.action);
          }
          if (s.field === 'entityType') {
            return s.direction === 'desc' ? desc(auditLogs.entityType) : asc(auditLogs.entityType);
          }
          if (s.field === 'id') {
            return s.direction === 'desc' ? desc(auditLogs.id) : asc(auditLogs.id);
          }
          return null;
        })
        .filter((v): v is ReturnType<typeof asc> => v !== null)
    : [desc(auditLogs.createdAt), desc(auditLogs.id)];

  const [countRow] = await db
    .select({ c: count() })
    .from(auditLogs)
    .where(and(...where));

  const totalRecords = Number((countRow?.c as unknown as bigint) ?? 0n);

  const data = await db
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
    .where(and(...where))
    .orderBy(...orderBy)
    .limit(p.limit)
    .offset(p.offset);

  return { data, totalRecords };
}

export async function getAuditLogRepo(id: string, companyId: string): Promise<AuditLogRow | null> {
  const enabled = await ensureAuditStorageReady();
  if (!enabled) return null;

  const [row] = await db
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
    .where(and(eq(auditLogs.id, id), eq(auditLogs.companyId, companyId)))
    .limit(1);

  return row ?? null;
}
