import { useMemo } from 'react';
import { StockMovementType } from '@/db/schemas/enums';
import { formatDateTime } from '@/lib/date';
import { ClientDataTable, type VxColumnDef } from '@/shared/datatable';
import { DetailPage } from '@/shared/layout';
import type { StockMovement } from '@/features/inventory/stock/types/inventory-stock.types';
import { stockMovementTypeLabelByValue } from '../../constants/stock-options';
import { useStockLevelDetail } from '../../hooks/use-stock-level-detail';
import { getInventoryStockErrorMessage } from '../../utils/inventory-stock-error';

type Movement = StockMovement;

const movementId = (row: Movement) => row.id;
const BACK = { to: '/inventory/stock-levels', label: 'Back to stock levels' };

export function StockLevelDetailPage() {
  const { valid, level, movements, view } = useStockLevelDetail();
  const data = level.data;

  const columns = useMemo<VxColumnDef<Movement>[]>(
    () => [
      {
        id: 'createdAt',
        accessorKey: 'createdAt',
        header: 'When',
        enableHiding: false,
        cell: ({ row }) => (row.original.createdAt ? formatDateTime(row.original.createdAt) : '-'),
      },
      {
        id: 'type',
        header: 'Type',
        cell: ({ row }) => {
          const type = Number(row.original.movementType);
          return stockMovementTypeLabelByValue.get(type) ?? String(type);
        },
      },
      {
        id: 'quantity',
        header: 'Quantity',
        cell: ({ row }) => {
          const type = Number(row.original.movementType);
          const out = type === StockMovementType.ISSUE || type === StockMovementType.TRANSFER_OUT;
          return `${out ? '-' : '+'}${view.quantity(row.original.quantity)}`;
        },
      },
    ],
    [view],
  );

  const error = !valid
    ? 'Invalid stock level'
    : level.isError
      ? getInventoryStockErrorMessage(level.error, 'Failed to load stock level')
      : undefined;

  return (
    <DetailPage
      title="Stock level"
      description={data ? `${view.productName} at ${view.locationName}` : undefined}
      back={BACK}
      loading={valid && level.isLoading}
      error={error}
      onRetry={valid ? () => void level.refetch() : undefined}
      summary={
        data
          ? [
              {
                label: 'Available quantity',
                value: view.quantity(data.quantity),
                hint: `Updated ${data.updatedAt ?? '-'}`,
              },
              {
                label: 'Pending incoming',
                value: view.quantity(data.pendingIncomingQuantity ?? '0'),
                hint: 'Awaiting acknowledgement',
              },
              {
                label: 'Pending to issue',
                value: view.quantity(data.pendingToIssueQuantity ?? '0'),
                hint: 'From this store',
              },
              {
                label: 'Issued, not acknowledged',
                value: view.quantity(data.pendingReceiptByDestinationQuantity ?? '0'),
                hint: 'Pending destination acknowledgement',
              },
            ]
          : undefined
      }
    >
      {data ? (
        <section aria-labelledby="stock-level-movements" className="space-y-2">
          <h2 id="stock-level-movements" className="text-sm font-semibold">
            Recent item movements at this store
          </h2>
          <ClientDataTable
            label="Recent item movements at this store"
            tableId="stock-level-movements"
            columns={columns}
            getRowId={movementId}
            rows={movements.data?.data ?? []}
            loading={movements.isLoading}
            error={movements.error ? 'Movement history could not be loaded.' : null}
            onRetry={() => void movements.refetch()}
            emptyTitle="No movement records found."
          />
        </section>
      ) : null}
    </DetailPage>
  );
}
