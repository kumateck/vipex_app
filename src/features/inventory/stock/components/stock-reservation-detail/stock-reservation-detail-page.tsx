import { useMemo } from 'react';
import { ClientDataTable, type VxColumnDef } from '@/shared/datatable';
import { DetailPage, StatusBadge } from '@/shared/layout';
import type { StockReservationAllocation } from '@/features/inventory/stock/types/inventory-stock.types';
import { useStockReservationDetail } from '../../hooks/use-stock-reservation-detail';
import { RESERVATION_STATUS, statusOrUnknown } from '../../utils/inventory-status-labels';

const allocationId = (row: StockReservationAllocation) => row.id;

export function StockReservationDetailPage() {
  const { query, data, names, lotBatch, requestLabel, lineLabel } = useStockReservationDetail();
  const status = data ? statusOrUnknown(RESERVATION_STATUS, data.status) : null;

  const columns = useMemo<VxColumnDef<StockReservationAllocation>[]>(
    () => [
      { id: 'sequenceNo', accessorKey: 'sequenceNo', header: 'Sequence', enableHiding: false },
      {
        id: 'source',
        header: 'Source Location',
        cell: ({ row }) => names.locationName(row.original.sourceLocationId),
      },
      { id: 'lot', header: 'Source Lot', cell: ({ row }) => lotBatch(row.original.sourceLotId) },
      { id: 'reserved', accessorKey: 'reservedQuantity', header: 'Reserved' },
      { id: 'issued', accessorKey: 'issuedQuantity', header: 'Issued' },
      { id: 'status', accessorKey: 'status', header: 'Status' },
    ],
    [names, lotBatch],
  );

  return (
    <DetailPage
      title="Stock Reservation Detail"
      description={data ? names.productName(data.productId) : undefined}
      back={{ to: '/inventory/stock-reservations', label: 'Back to reservations' }}
      status={status ? <StatusBadge tone={status.tone}>{status.label}</StatusBadge> : undefined}
      loading={query.isLoading}
      error={query.error}
      onRetry={() => void query.refetch()}
      summary={
        data
          ? [
              { label: 'Requested', value: data.requestedQuantity },
              { label: 'Reserved', value: data.reservedQuantity },
              { label: 'Issued', value: data.issuedQuantity },
              { label: 'Short', value: data.shortQuantity },
            ]
          : undefined
      }
    >
      {!query.isLoading && !data && !query.error ? (
        <p className="text-muted-foreground text-sm">Reservation not found.</p>
      ) : null}
      {data ? (
        <>
          <dl className="grid gap-x-6 gap-y-2 text-sm md:grid-cols-3">
            {[
              ['ID', data.id],
              ['Request', requestLabel ?? data.requestId],
              ['Line', lineLabel ?? data.requestLineId],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-muted-foreground text-xs">{label}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <ClientDataTable
            label="Allocations"
            tableId="stock-reservation-allocations"
            columns={columns}
            getRowId={allocationId}
            rows={data.allocations ?? []}
            initialSorting={[{ id: 'sequenceNo', desc: false }]}
            emptyTitle="No allocations yet."
          />
        </>
      ) : null}
    </DetailPage>
  );
}
