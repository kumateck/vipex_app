import { useCallback, useMemo, useState } from 'react';
import { FilterSelect } from '@/shared/layout';
import type { EntityAuditLog } from '../../api';
import { useAuditDateRange } from '../../hooks/use-audit-date-range';
import { useAuditLogColumns } from '../../hooks/use-audit-log-columns';
import { useAuditLogReport } from '../../hooks/use-audit-log-report';
import { ALL_AUDIT, AUDIT_MODULE_OPTIONS } from '../../utils/audit-report-options';
import { AuditReportView } from '../audit-report-page/audit-report-view';

const getRowId = (row: EntityAuditLog) => row.id;

/** Audit trail by module: action, actor and affected record per module. */
export function AuditTrailByModulePage() {
  const dates = useAuditDateRange();
  const [entityType, setEntityType] = useState(ALL_AUDIT);
  const filters = useMemo(
    () => ({ entityType: entityType !== ALL_AUDIT ? entityType : undefined, ...dates.filters }),
    [dates.filters, entityType],
  );
  const report = useAuditLogReport(filters);
  const columns = useAuditLogColumns();
  const { setSearch } = report.table;
  const { setFrom, setTo } = dates;
  const reset = useCallback(() => {
    setSearch('');
    setFrom('');
    setTo('');
    setEntityType(ALL_AUDIT);
  }, [setFrom, setSearch, setTo]);

  return (
    <AuditReportView
      title="Audit Trail by Module"
      description="Track audit events by module, including action, actor, and affected record."
      tableId="audit-trail-by-module"
      columns={columns}
      getRowId={getRowId}
      table={report.table}
      tableProps={report.tableProps}
      dates={dates}
      searchPlaceholder="Search action, message, or module"
      filtered={entityType !== ALL_AUDIT}
      onReset={reset}
      auditRows={report.rows}
      exportPrefix="audit-trail-by-module"
      loading={report.result.isLoading}
      filters={
        <FilterSelect
          label="Module"
          allLabel="All modules"
          value={entityType}
          onChange={setEntityType}
          options={AUDIT_MODULE_OPTIONS}
        />
      }
    />
  );
}
