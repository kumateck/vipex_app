import { useCallback, useMemo, useState } from 'react';
import { FilterSelect } from '@/shared/layout';
import { useListUserOptionsQuery } from '@/features/users/api/users.api';
import type { EntityAuditLog } from '../../api';
import { useAuditDateRange } from '../../hooks/use-audit-date-range';
import { useAuditLogColumns } from '../../hooks/use-audit-log-columns';
import { useAuditLogReport } from '../../hooks/use-audit-log-report';
import { ALL_AUDIT } from '../../utils/audit-report-options';
import { AuditReportView } from '../audit-report-page/audit-report-view';

const getRowId = (row: EntityAuditLog) => row.id;

/** Audit trail by user: one user's activity across modules. */
export function AuditTrailByUserPage() {
  const dates = useAuditDateRange();
  const [actorUserId, setActorUserId] = useState(ALL_AUDIT);
  const { data: users = [] } = useListUserOptionsQuery();
  const userOptions = useMemo(
    () => users.map((user) => ({ value: user.id, label: user.fullname })),
    [users],
  );
  const filters = useMemo(
    () => ({ actorUserId: actorUserId !== ALL_AUDIT ? actorUserId : undefined, ...dates.filters }),
    [actorUserId, dates.filters],
  );
  const report = useAuditLogReport(filters);
  const columns = useAuditLogColumns();
  const { setSearch } = report.table;
  const { setFrom, setTo } = dates;
  const reset = useCallback(() => {
    setSearch('');
    setFrom('');
    setTo('');
    setActorUserId(ALL_AUDIT);
  }, [setFrom, setSearch, setTo]);

  return (
    <AuditReportView
      title="Audit Trail by User"
      description="Review user-level audit activity across modules, actions, and affected records."
      tableId="audit-trail-by-user"
      columns={columns}
      getRowId={getRowId}
      table={report.table}
      tableProps={report.tableProps}
      dates={dates}
      searchPlaceholder="Search action, module, or message"
      filtered={actorUserId !== ALL_AUDIT}
      onReset={reset}
      auditRows={report.rows}
      exportPrefix="audit-trail-by-user"
      loading={report.result.isLoading}
      filters={
        <FilterSelect
          label="User"
          allLabel="All users"
          value={actorUserId}
          onChange={setActorUserId}
          options={userOptions}
        />
      }
    />
  );
}
