import { ServerDataTable } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { PaginationMeta, PaginationRequestDto } from '@/server/types/pagination.types';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { useQueryTablePaging } from '../parcel-query-table';
import { useDeliveryCashierColumns } from './use-delivery-cashier-columns';

type SortField = { field: string; direction: 'asc' | 'desc' };
type CashierFilters = {
  companyId?: string | null;
  destinationId?: string | null;
  status?: number | null;
};

type DeliveryCashierTableProps = {
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: () => void;
  query: { page?: number; pageSize?: number; search?: string; sort?: SortField[] };
  data: ParcelSearchRow[];
  meta: PaginationMeta | undefined;
  loading: boolean;
  refreshing: boolean;
  error: boolean;
  onRetry: () => void;
  onRequestChange: (request: PaginationRequestDto<CashierFilters>) => void;
  onFinalize: (parcel: ParcelSearchRow) => void;
  onReturnToPickup: (parcel: ParcelSearchRow) => void;
  isReturningToPickup: boolean;
};

const getRowId = (row: ParcelSearchRow) => row.id;

/** Finalization list: parcels the rider handed to the customer, waiting for the rider's money. */
export function DeliveryCashierTable({
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  query,
  data,
  meta,
  loading,
  refreshing,
  error,
  onRetry,
  onRequestChange,
  ...actions
}: DeliveryCashierTableProps) {
  const columns = useDeliveryCashierColumns(actions);
  const paging = useQueryTablePaging({ query, meta, rowCount: data.length, onRequestChange });

  return (
    <ServerDataTable
      label="Deliveries to finalize"
      tableId="parcel-delivery-cashier"
      columns={columns}
      getRowId={getRowId}
      columnToggle
      rows={data}
      {...paging}
      loading={loading}
      refreshing={refreshing}
      error={error ? 'Deliveries to finalize could not be loaded.' : null}
      onRetry={onRetry}
      emptyTitle={query.search ? 'No deliveries match this search' : 'No deliveries to finalize'}
      toolbar={
        <FilterBar
          search={{
            value: searchInput,
            onChange: onSearchInputChange,
            placeholder: 'Search by tracking, booking, receiver',
            onSubmit: onSearchSubmit,
          }}
        />
      }
    />
  );
}
