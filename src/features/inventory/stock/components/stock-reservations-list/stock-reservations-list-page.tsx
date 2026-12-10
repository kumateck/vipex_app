import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage, StatusBadge } from '@/shared/layout';
import { useStockReservationsList } from '../../hooks/use-stock-reservations-list';
import {
  RESERVATION_STATUS,
  reservationIsClosed,
  statusOrUnknown,
} from '../../utils/inventory-status-labels';

type ReservationRow = NonNullable<
  ReturnType<typeof useStockReservationsList>['result']['data']
>['data'][number];

const getRowId = (row: ReservationRow) => row.id;
const qty = (value: string | number) => <span className="tabular-nums">{value}</span>;

/** Stock reservations (ERP list template). Allocate and Issue unchanged (not for issued or cancelled). */
export function StockReservationsListPage() {
  const page = useStockReservationsList();
  const { productName, locationName, requestLabel, allocate, issue, busy } = page;

  const columns = useMemo<VxColumnDef<ReservationRow>[]>(
    () => [
      {
        id: 'reservation',
        header: 'Reservation',
        cell: ({ row }) => (
          <Link
            className="underline"
            to={`/inventory/stock-reservations/view/${row.original.id}`}
            title={row.original.id}
          >
            View reservation
          </Link>
        ),
      },
      {
        id: 'request',
        header: 'Request',
        cell: ({ row }) => (
          <Link
            className="underline"
            to={`/inventory/stock-requests/view/${row.original.requestId}`}
            title={row.original.requestId}
          >
            {requestLabel.get(row.original.requestId) ??
              locationName.get(row.original.requesterLocationId) ??
              'View request'}
          </Link>
        ),
      },
      {
        id: 'product',
        header: 'Product',
        cell: ({ row }) => productName.get(row.original.productId) ?? 'Unknown product',
      },
      {
        id: 'quantity',
        header: 'Quantity',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-32"
            lines={[
              { label: 'Requested', value: qty(row.original.requestedQuantity), strong: true },
              { label: 'Reserved', value: qty(row.original.reservedQuantity) },
              { label: 'Issued', value: qty(row.original.issuedQuantity) },
              { label: 'Short', value: qty(row.original.shortQuantity) },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = statusOrUnknown(RESERVATION_STATUS, row.original.status);
          return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => {
          const disabled = busy || reservationIsClosed(row.original.status);
          return (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={disabled}
                onClick={() => void allocate(row.original.id)}
              >
                Allocate
              </Button>
              <Button size="sm" disabled={disabled} onClick={() => void issue(row.original.id)}>
                Issue
              </Button>
            </div>
          );
        },
      },
    ],
    [allocate, busy, issue, locationName, productName, requestLabel],
  );

  return (
    <ListPage
      title="Stock reservations"
      description="Stock held for requests, with what has been allocated, issued or is short."
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/inventory/stock-reservations/exceptions">Exceptions</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/inventory/stock-allocation-policy">Allocation policy</Link>
          </Button>
        </>
      }
    >
      <ServerDataTable
        label="Stock reservations"
        tableId="inventory-stock-reservations"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle="No reservations found"
        toolbar={
          <FilterBar
            search={{
              value: page.table.search,
              onChange: page.table.setSearch,
              placeholder: 'Search product, location or notes',
            }}
            active={page.table.search.trim() !== ''}
            onReset={() => page.table.setSearch('')}
          />
        }
        {...serverListProps(page.table, page.result, 'Reservations could not be loaded.')}
      />
    </ListPage>
  );
}
