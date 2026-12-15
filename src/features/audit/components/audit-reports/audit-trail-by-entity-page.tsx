import { useCallback, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { FilterSelect } from '@/shared/layout';
import type { EntityAuditLog } from '../../api';
import { useAuditDateRange } from '../../hooks/use-audit-date-range';
import { useAuditLogColumns } from '../../hooks/use-audit-log-columns';
import { useAuditLogReport } from '../../hooks/use-audit-log-report';
import { ALL_AUDIT, AUDIT_ENTITY_MODULE_OPTIONS } from '../../utils/audit-report-options';
import { AuditReportView } from '../audit-report-page/audit-report-view';

const getRowId = (row: EntityAuditLog) => row.id;

/** Audit trail by entity: every action against one record. */
export function AuditTrailByEntityPage() {
  const dates = useAuditDateRange();
  const [entityType, setEntityType] = useState(ALL_AUDIT);
  const [entityId, setEntityId] = useState('');
  const filters = useMemo(
    () => ({
      entityType: entityType !== ALL_AUDIT ? entityType : undefined,
      entityId: entityId.trim() || undefined,
      ...dates.filters,
    }),
    [dates.filters, entityId, entityType],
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
    setEntityId('');
  }, [setFrom, setSearch, setTo]);

  return (
    <AuditReportView
      title="Audit Trail by Entity"
      description="Investigate all audit actions performed against a specific entity record."
      tableId="audit-trail-by-entity"
      columns={columns}
      getRowId={getRowId}
      table={report.table}
      tableProps={report.tableProps}
      dates={dates}
      searchPlaceholder="Search action, message, or entity type"
      filtered={entityType !== ALL_AUDIT || entityId.trim() !== ''}
      onReset={reset}
      auditRows={report.rows}
      exportPrefix="audit-trail-by-entity"
      loading={report.result.isLoading}
      filters={
        <>
          <FilterSelect
            label="Module"
            allLabel="All modules"
            value={entityType}
            onChange={setEntityType}
            options={AUDIT_ENTITY_MODULE_OPTIONS}
          />
          <Input
            aria-label="Entity ID"
            className="w-48 print:hidden"
            value={entityId}
            onChange={(event) => setEntityId(event.target.value)}
            placeholder="Enter entity ID"
          />
        </>
      }
    />
  );
}
