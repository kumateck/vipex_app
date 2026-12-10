import { useGetAuditAnalyticsSummaryQuery } from '@/features/audit/api';
import { useListCompanyModulesQuery } from '@/features/company-modules/api';
import { useListRolesQuery } from '@/features/rbac/api/rbac.api';
import { useListUsersQuery } from '@/features/users/api/users.api';
import { PermissionKeys } from '@/shared/permissions/constants';
import { combineDashboardQueries, gated, toDateTimeRange } from '../utils/dashboard-queries';
import { useDashboardScope } from './use-dashboard-scope';

/** IT dashboard data: access and module audit signals, users, roles and module state. */
export function useItDashboard() {
  const scope = useDashboardScope();
  const { user, permissions, skip, from, to } = scope;
  const companyId = user?.company?.id ?? null;
  const canListAudit = permissions.has(PermissionKeys.CanListAuditLogs);
  const canReadUsers = permissions.has(PermissionKeys.CanReadUsers);
  const canReadRoles = permissions.has(PermissionKeys.CanReadRoles);
  const canManageModules = permissions.has(PermissionKeys.CanManageCompanyModules);

  const auditAnalytics = useGetAuditAnalyticsSummaryQuery(toDateTimeRange(from, to), {
    skip: skip || !canListAudit,
  });
  const roles = useListRolesQuery(
    { page: 1, pageSize: 100, filters: { companyId, includeDeleted: false } },
    { skip: skip || !canReadRoles },
  );
  const users = useListUsersQuery(
    { page: 1, pageSize: 100, filters: { companyId } },
    { skip: skip || !canReadUsers },
  );
  const modules = useListCompanyModulesQuery(undefined, { skip: skip || !canManageModules });
  const state = combineDashboardQueries([auditAnalytics, roles, users, modules]);

  const audit = auditAnalytics.data;
  const moduleRows = modules.data ?? [];
  const enabled = moduleRows.filter((module) => module.isEnabled).length;
  const disabled = moduleRows.filter((module) => !module.isEnabled).length;
  const core = moduleRows.filter((module) => module.isCore).length;
  const totalEvents = audit?.totalEvents ?? 0;
  const roleChanges = audit?.rolePermissionChanges ?? 0;
  const moduleChanges = audit?.moduleChanges ?? 0;
  const securitySignals = audit?.securitySignals ?? 0;

  const metrics = [
    { label: 'Audit Events', value: gated(canListAudit, totalEvents) },
    { label: 'Role/Permission Changes', value: gated(canListAudit, roleChanges) },
    { label: 'Module Changes', value: gated(canListAudit, moduleChanges) },
    { label: 'Security Signals', value: gated(canListAudit, securitySignals) },
    {
      label: 'Active Users (sampled)',
      value: gated(canReadUsers, users.data?.meta.totalRecords ?? 0),
    },
    { label: 'Roles', value: gated(canReadRoles, roles.data?.meta.totalRecords ?? 0) },
  ];
  const securityActivityData = [
    { label: 'Audit Events', value: totalEvents },
    { label: 'Role/Perm Changes', value: roleChanges },
    { label: 'Module Changes', value: moduleChanges },
    { label: 'Security Signals', value: securitySignals },
  ];
  const moduleStateData = [
    { label: 'Enabled', value: enabled },
    { label: 'Disabled', value: disabled },
    { label: 'Core', value: core },
  ];
  const stateRows = [
    { label: 'Users loaded', value: gated(canReadUsers, users.data?.data.length ?? 0) },
    { label: 'Roles loaded', value: gated(canReadRoles, roles.data?.data.length ?? 0) },
    { label: 'Enabled modules', value: gated(canManageModules, enabled) },
    { label: 'Disabled modules', value: gated(canManageModules, disabled) },
    { label: 'Core modules', value: gated(canManageModules, core) },
  ];
  const techEvents = (audit?.recentTechEvents ?? []).map((row) => ({
    id: row.id,
    title: `${row.entityType} • ${row.action}`,
    message: row.message,
    createdAt: row.createdAt,
  }));

  return {
    scope,
    ...state,
    metrics,
    securityActivityData,
    moduleStateData,
    stateRows,
    techEvents,
  };
}
