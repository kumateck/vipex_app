import { Elysia, t } from 'elysia';
import { authPlugin, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { PermissionKeys, type PermissionKey } from '@/shared/permissions/constants';
import { auditReportQuery, auditReportResponse, auditSignalQuery } from './schemas';
import { getAuditReport } from './service';

function auditReportRoute(
  report: Parameters<typeof getAuditReport>[1],
  permission: PermissionKey,
  operationId: string,
  summary: string,
) {
  const query =
    report === 'suspicious'
      ? t.Object({ ...auditReportQuery.properties, signal: auditSignalQuery })
      : auditReportQuery;

  return new Elysia({ name: operationId }).use(authPlugin).get(
    `/audit/${report}`,
    ({ user, query, set }) => {
      set.headers['cache-control'] = 'private, no-store';
      return getAuditReport(user?.companyId, report, query);
    },
    {
      query,
      response: auditReportResponse,
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanListAuditLogs, permission),
      ],
      detail: { tags: ['Reporting', 'Audit'], summary, operationId },
    },
  );
}

export const auditReportRoutes = new Elysia({ name: 'audit-reports' })
  .use(
    auditReportRoute(
      'user',
      PermissionKeys.CanViewReportAuditUser,
      'getUserAuditReport',
      'List audit events by user',
    ),
  )
  .use(
    auditReportRoute(
      'module',
      PermissionKeys.CanViewReportAuditModule,
      'getModuleAuditReport',
      'List audit events by module',
    ),
  )
  .use(
    auditReportRoute(
      'entity',
      PermissionKeys.CanViewReportAuditEntity,
      'getEntityAuditReport',
      'List audit events by entity',
    ),
  )
  .use(
    auditReportRoute(
      'suspicious',
      PermissionKeys.CanViewReportAuditSuspicious,
      'getSuspiciousAuditReport',
      'List suspicious audit changes',
    ),
  )
  .use(
    auditReportRoute(
      'deleted',
      PermissionKeys.CanViewReportAuditDeleted,
      'getDeletedAuditReport',
      'List soft-deleted parcel audit events',
    ),
  )
  .use(
    auditReportRoute(
      'roles',
      PermissionKeys.CanViewReportAuditRoles,
      'getRoleAuditReport',
      'List role and permission audit events',
    ),
  );
