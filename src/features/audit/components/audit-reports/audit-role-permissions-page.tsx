import { useCallback, useMemo } from 'react';
import type { EntityAuditLog } from '../../api';
import { useAuditDateRange } from '../../hooks/use-audit-date-range';
import { useAuditLogColumns } from '../../hooks/use-audit-log-columns';
import { useAuditLogReport } from '../../hooks/use-audit-log-report';
import { readPermissionCount } from '../../utils/audit-report-options';
import { AuditReportView } from '../audit-report-page/audit-report-view';

const getRowId = (row: EntityAuditLog) => row.id;
const EVENT_LINES = [
  (row: EntityAuditLog) => ({ label: 'Permissions', value: readPermissionCount(row.metadata) }),
];

/** Role and permission audit events (create, update, delete, permission changes). */
export function UserRolePermissionsAuditPage() {
  const dates = useAuditDateRange();
  const filters = useMemo(() => ({ entityType: 'role', ...dates.filters }), [dates.filters]);
  const report = useAuditLogReport(filters);
  const columns = useAuditLogColumns({
    recordHeader: 'Role',
    hideModule: true,
    actorLabel: 'Changed by',
    eventLines: EVENT_LINES,
  });
  const { setSearch } = report.table;
  const { setFrom, setTo } = dates;
  const reset = useCallback(() => {
    setSearch('');
    setFrom('');
    setTo('');
  }, [setFrom, setSearch, setTo]);

  return (
    <AuditReportView
      title="User Role Permissions"
      description="Review role and permission audit events including create, update, delete, and permission changes."
      tableId="audit-role-permissions"
      columns={columns}
      getRowId={getRowId}
      table={report.table}
      tableProps={report.tableProps}
      dates={dates}
      searchPlaceholder="Search role audit activity"
      onReset={reset}
      auditRows={report.rows}
      exportPrefix="audit-role-permissions"
      loading={report.result.isLoading}
    />
  );
}
