import { memo } from 'react';
import { ClientDataTable } from '@/shared/datatable';
import { useParcelAnalyticsStatusColumns } from '../../hooks';
import type { ParcelAnalyticsStatus } from '../../types';

const getRowId = (row: ParcelAnalyticsStatus) => String(row.status);

/** Parcel totals by current status. A parcel count opens the matching parcels. */
export const ParcelAnalyticsStatusTable = memo(function ParcelAnalyticsStatusTable({
  rows,
  onSelect,
}: {
  rows: ParcelAnalyticsStatus[];
  onSelect: (status: number) => void;
}) {
  const columns = useParcelAnalyticsStatusColumns(onSelect);
  return (
    <ClientDataTable
      label="Parcel totals by current status"
      tableId="parcel-analytics-status"
      columns={columns}
      getRowId={getRowId}
      rows={rows}
      initialPageSize={50}
      emptyTitle="No parcels match these filters."
    />
  );
});
