import { memo } from 'react';
import { ClientDataTable } from '@/shared/datatable';
import { useParcelAnalyticsBranchColumns } from '../../hooks';
import type { ParcelAnalyticsBranch, ParcelAnalyticsReport } from '../../types';

const getRowId = (row: ParcelAnalyticsBranch) => row.branchId;

/** Branch comparison with one count column per status; the table scrolls sideways. */
export const ParcelAnalyticsBranches = memo(function ParcelAnalyticsBranches({
  report,
  onSelect,
}: {
  report: ParcelAnalyticsReport;
  onSelect: (branchId: string, status?: number) => void;
}) {
  const columns = useParcelAnalyticsBranchColumns(report, onSelect);
  return (
    <ClientDataTable
      label="Branch comparison with current status counts"
      tableId="parcel-analytics-branches"
      columns={columns}
      getRowId={getRowId}
      rows={report.branches}
      initialPageSize={50}
      columnToggle
      emptyTitle="No branches match these filters."
    />
  );
});
