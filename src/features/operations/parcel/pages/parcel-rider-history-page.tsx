import { ParcelContentCell, ParcelCustomerCell } from '../components/parcel-party-route-cells';
import { useMemo } from 'react';
import {
  ClientDataTable,
  StackedCell,
  useClientSearch,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { type RiderDoorstepRecord, useListRiderDoorstepParcelsQuery } from '../api/parcel.api';

const getRowId = (row: RiderDoorstepRecord) => row.deliveryId;
const NONE: RiderDoorstepRecord[] = [];
const formatGhs = (psw: number) => `GHS ${(psw / 100).toFixed(2)}`;
const toText = (row: RiderDoorstepRecord) =>
  [row.bookingCode, row.parcelDetails, row.receiverName, row.receiverPhone, row.parcelStatus].join(
    ' ',
  );

/** The signed-in rider's completed doorstep deliveries (ERP list template). */
export function ParcelRiderHistoryPage() {
  const riderUserId = useAuthStore((state) => state.user?.id ?? '');
  const query = useListRiderDoorstepParcelsQuery(
    { riderUserId, mode: 'history' },
    { skip: !riderUserId },
  );

  const columns = useMemo<VxColumnDef<RiderDoorstepRecord>[]>(
    () => [
      { accessorKey: 'bookingCode', header: 'Booking' },
      {
        id: 'receiver',
        header: 'Customer',
        accessorFn: (row) => row.receiverName ?? '',
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} showSender={false} />,
      },
      {
        accessorKey: 'parcelDetails',
        header: 'Parcel',
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'delivery',
        header: 'Delivery',
        accessorFn: (row) => row.parcelStatus,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Status', value: row.original.parcelStatus, strong: true },
              { label: 'Fee', value: formatGhs(row.original.deliveryFeePsw) },
            ]}
          />
        ),
      },
    ],
    [],
  );
  const all = useMemo(() => query.data?.rows ?? NONE, [query.data?.rows]);
  const search = useClientSearch(all, toText);

  return (
    <ListPage
      title="Rider delivery history"
      description="Successful handovers and finalized home deliveries."
    >
      <ClientDataTable
        label="Rider delivery history"
        tableId="parcel-rider-history"
        columns={columns}
        getRowId={getRowId}
        rows={search.rows}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Delivery history could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle={
          search.searching ? 'No deliveries match this search' : 'No completed deliveries yet'
        }
        toolbar={
          <FilterBar
            search={{
              value: search.search,
              onChange: search.setSearch,
              placeholder: 'Search booking, parcel, receiver',
            }}
            active={search.searching}
            onReset={() => search.setSearch('')}
          />
        }
      />
    </ListPage>
  );
}
