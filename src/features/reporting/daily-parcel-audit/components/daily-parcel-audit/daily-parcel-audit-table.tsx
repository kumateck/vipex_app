import { ClientDataTable } from '@/shared/datatable';
import type {
  DailyParcelAuditRow,
  DailyParcelAuditView,
} from '../../types/daily-parcel-audit.types';
import { useDailyParcelAuditColumns } from './use-daily-parcel-audit-columns';

const getRowId = (row: DailyParcelAuditRow) => row.parcelId;

export function DailyParcelAuditTable({
  rows,
  view,
}: {
  rows: DailyParcelAuditRow[];
  view: DailyParcelAuditView;
}) {
  const columns = useDailyParcelAuditColumns(view);
  return (
    <ClientDataTable
      label="Daily parcel audit"
      tableId="daily-parcel-audit"
      columns={columns}
      getRowId={getRowId}
      rows={rows}
      initialPageSize={25}
      emptyTitle="No parcels match these filters."
    />
  );
}
