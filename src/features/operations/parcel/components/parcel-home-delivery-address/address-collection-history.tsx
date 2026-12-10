import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { ViewParcelDetailsButton } from '@/features/operations/parcel-details';
import { formatDateTimeTZ } from '@/lib/date';
import { ServerDataTable, type VxColumnDef } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { CollectedAddressRow } from '../../api/parcel.api';
import { useQueryTablePaging } from '../parcel-query-table';
import { useAddressCollectionHistory } from './hooks/use-address-collection-history';

const emptyRows: CollectedAddressRow[] = [];
const getRowId = (row: CollectedAddressRow) => row.id;

const columns: VxColumnDef<CollectedAddressRow>[] = [
  { accessorKey: 'bookingCode', header: 'Booking', enableSorting: false },
  { accessorKey: 'receiverName', header: 'Receiver', enableSorting: false },
  { accessorKey: 'dropoffAddress', header: 'Delivery address', enableSorting: false },
  {
    accessorKey: 'addressCollectedAt',
    header: 'Collected at',
    enableSorting: false,
    cell: ({ row }) => formatDateTimeTZ(row.original.addressCollectedAt),
  },
  {
    id: 'actions',
    header: 'Action',
    enableSorting: false,
    cell: ({ row }) => <ViewParcelDetailsButton parcelId={row.original.id} />,
  },
];

/** Addresses already collected at this branch, searchable and filterable by collection date. */
export function AddressCollectionHistory() {
  const history = useAddressCollectionHistory();
  const rows = history.data ?? emptyRows;
  const paging = useQueryTablePaging({
    query: { page: history.meta.page, pageSize: history.meta.pageSize },
    meta: history.meta,
    rowCount: rows.length,
    onRequestChange: history.onPageChange,
  });
  return (
    <ServerDataTable
      label="Collected delivery addresses"
      tableId="parcel-address-collection-history"
      columns={columns}
      getRowId={getRowId}
      rows={rows}
      {...paging}
      loading={history.isFetching && !history.data}
      refreshing={history.isFetching && Boolean(history.data)}
      error={history.isError ? 'Could not load collected addresses.' : null}
      onRetry={() => void history.refetch()}
      emptyTitle="No collected addresses found."
      toolbar={
        <FilterBar
          filtersInDialog
          search={{
            value: history.searchInput,
            onChange: history.setSearchInput,
            placeholder: 'Search by tracking, booking, receiver',
            onSubmit: history.onSearch,
          }}
        >
          <DatePicker
            date={history.date}
            onDateChange={history.onDateChange}
            placeholder="Collection date"
            className="w-auto"
          />
          {history.date ? (
            <Button type="button" variant="ghost" onClick={() => history.onDateChange(undefined)}>
              Clear date
            </Button>
          ) : null}
        </FilterBar>
      }
    />
  );
}
