import { useCallback, useMemo } from 'react';
import { useAuditDateRange } from '../../hooks/use-audit-date-range';
import { useAuditLogReport } from '../../hooks/use-audit-log-report';
import { useDeletedParcelAuditColumns } from '../../hooks/use-deleted-parcel-audit-columns';
import { mapDeletedAuditRows, type DeletedParcelAuditRow } from '../../utils/deleted-parcel-audit';
import { AuditReportView } from '../audit-report-page/audit-report-view';

const getRowId = (row: DeletedParcelAuditRow) => row.id;

/** Soft-deleted parcels with the deletion reason and linked payment void status. */
export function DeletedParcelAuditPage() {
  const dates = useAuditDateRange();
  const filters = useMemo(
    () => ({ entityType: 'parcel', action: 'PARCEL_SOFT_DELETED', ...dates.filters }),
    [dates.filters],
  );
  const report = useAuditLogReport(filters);
  const rows = useMemo(() => mapDeletedAuditRows(report.rows), [report.rows]);
  const columns = useDeletedParcelAuditColumns();
  const { setSearch } = report.table;
  const { setFrom, setTo } = dates;
  const reset = useCallback(() => {
    setSearch('');
    setFrom('');
    setTo('');
  }, [setFrom, setSearch, setTo]);

  return (
    <AuditReportView
      title="Deleted Parcels Audit"
      description="Soft-deleted parcels with deletion reason and linked payment deletion status."
      tableId="audit-deleted-parcels"
      columns={columns}
      getRowId={getRowId}
      table={report.table}
      tableProps={{ ...report.tableProps, rows }}
      dates={dates}
      searchPlaceholder="Search by action/message"
      onReset={reset}
    />
  );
}
