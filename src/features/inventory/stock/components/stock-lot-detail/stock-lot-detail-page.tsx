import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { formatDateTime as formatDateTimeShared } from '@/lib/dates';
import { ClientDataTable } from '@/shared/datatable';
import { DetailPage, StatusBadge } from '@/shared/layout';
import { useGetStockLotQuery } from '@/features/inventory/api';
import type { StockLotMovement } from '@/features/inventory/stock/types/inventory-stock.types';
import { useInventoryNameLookups } from '../../hooks/use-inventory-name-lookups';
import { STOCK_LOT_STATUS, statusOf } from '../../utils/inventory-status-labels';
import { LOT_MOVEMENT_COLUMNS } from './stock-lot-columns';

const movementId = (row: StockLotMovement) => row.id;

export function StockLotDetailPage() {
  const { id = '' } = useParams();
  const { data, isLoading, error, refetch } = useGetStockLotQuery(id, { skip: !id });
  const names = useInventoryNameLookups();
  const status = data ? statusOf(STOCK_LOT_STATUS, data.status) : null;

  return (
    <DetailPage
      title={data ? `Lot ${data.batchNumber}` : 'Stock Lot Detail'}
      description={
        data
          ? `${names.productName(data.productId)} at ${names.locationName(data.locationId)}`
          : undefined
      }
      back={{ to: '/inventory/stock-lots', label: 'Back to lots' }}
      status={status ? <StatusBadge tone={status.tone}>{status.label}</StatusBadge> : undefined}
      actions={
        <Button asChild variant="outline">
          <Link to={`/inventory/stock-lots/traceability/${id}`}>Traceability</Link>
        </Button>
      }
      loading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      summary={
        data
          ? [
              { label: 'On hand', value: data.quantityOnHand },
              { label: 'Reserved', value: data.reservedQuantity },
              {
                label: 'Received',
                value: data.receivedAt ? formatDateTimeShared(data.receivedAt) : 'N/A',
              },
              {
                label: 'Expiry',
                value: data.expiryDate ? new Date(data.expiryDate).toLocaleDateString() : 'N/A',
              },
            ]
          : undefined
      }
    >
      {!isLoading && !data && !error ? (
        <p className="text-muted-foreground text-sm">Lot not found.</p>
      ) : null}
      {data ? (
        <ClientDataTable
          label="Lot movements"
          tableId="stock-lot-movements"
          columns={LOT_MOVEMENT_COLUMNS}
          getRowId={movementId}
          rows={data.movements ?? []}
          initialSorting={[{ id: 'createdAt', desc: true }]}
          emptyTitle="No lot movements yet."
        />
      ) : null}
    </DetailPage>
  );
}
