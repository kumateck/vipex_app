import { ClientDataTable, useClientSearch } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { RiderDoorstepRecord } from '../../api/parcel.api';
import { useRiderCurrentColumns } from './use-rider-current-columns';

type RiderCurrentTableProps = {
  rows: readonly RiderDoorstepRecord[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  onRetry: () => void;
  isReturning: boolean;
  pendingParcelIds: Set<string>;
  onOpenDeliveryDetails: (row: RiderDoorstepRecord) => void;
  onRequestChange: (row: RiderDoorstepRecord) => void;
  onReturn: (row: RiderDoorstepRecord) => Promise<void>;
};

const getRowId = (row: RiderDoorstepRecord) => row.deliveryId;
const toText = (row: RiderDoorstepRecord) =>
  [row.bookingCode, row.receiverName, row.receiverPhone, row.parcelDetails, row.parcelContent].join(
    ' ',
  );

/** The signed-in rider's dispatched parcels, searched in the browser (the list is loaded whole). */
export function RiderCurrentTable({
  rows,
  loading,
  refreshing,
  error,
  onRetry,
  ...actions
}: RiderCurrentTableProps) {
  const columns = useRiderCurrentColumns(actions);
  const search = useClientSearch(rows, toText);

  return (
    <ClientDataTable
      label="Rider current deliveries"
      tableId="parcel-rider-current"
      columns={columns}
      getRowId={getRowId}
      rows={search.rows}
      initialPageSize={10}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRetry={onRetry}
      emptyTitle={
        search.searching ? 'No deliveries match this search' : 'No parcels are dispatched to you'
      }
      toolbar={
        <FilterBar
          search={{
            value: search.search,
            onChange: search.setSearch,
            placeholder: 'Search booking, receiver, parcel',
          }}
          active={search.searching}
          onReset={() => search.setSearch('')}
        />
      }
    />
  );
}
