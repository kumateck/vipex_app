import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import { PermissionKeys } from '@/shared/permissions/constants';

type StockRequestLine = {
  id: string;
  productId: string;
  requestedQuantity: string;
  fulfilledQuantity: string;
  acknowledgedQuantity?: string | null;
  pendingAcknowledgementQuantity?: string | null;
  notes?: string | null;
};

type ProductUnitConversion = {
  unitOfMeasure: number;
  factorToBase: string | number;
};

type ProductLookup = {
  name?: string | null;
  unitConversions?: ProductUnitConversion[] | null;
};

type StockRequestDetails = {
  id: string;
  lines?: StockRequestLine[] | null;
};

type StockRequestLinesTableProps = {
  request: StockRequestDetails;
  productById: Map<string, ProductLookup>;
  canFulfill: boolean;
  canAcknowledge?: boolean;
  showActions?: boolean;
  isAutoFulfilling: boolean;
  onAutoFulfillLine: (lineId: string) => void;
};

const lineId = (line: StockRequestLine) => line.id;

function conversionsFor(product?: ProductLookup) {
  return (product?.unitConversions ?? []).map((item) => ({
    unitOfMeasure: item.unitOfMeasure,
    factorToBase: Number(item.factorToBase),
  }));
}

export function StockRequestLinesTable({
  request,
  productById,
  canFulfill,
  canAcknowledge = false,
  showActions = true,
  isAutoFulfilling,
  onAutoFulfillLine,
}: StockRequestLinesTableProps) {
  const columns = useMemo<VxColumnDef<StockRequestLine>[]>(() => {
    const base: VxColumnDef<StockRequestLine>[] = [
      {
        id: 'product',
        accessorFn: (line) => productById.get(line.productId)?.name ?? line.productId,
        header: 'Product',
        enableHiding: false,
      },
      {
        // Quantity group: requested, fulfilled, remaining and acknowledged.
        id: 'quantity',
        header: 'Quantity',
        cell: ({ row }) => {
          const line = row.original;
          const conversions = conversionsFor(productById.get(line.productId));
          const remaining = Math.max(
            0,
            Number(line.requestedQuantity) - Number(line.fulfilledQuantity),
          );
          return (
            <StackedCell
              className="min-w-44"
              lines={[
                {
                  label: 'Requested',
                  value: formatBaseQuantityWithBestUnits(line.requestedQuantity, conversions),
                  strong: true,
                },
                {
                  label: 'Fulfilled',
                  value: formatBaseQuantityWithBestUnits(line.fulfilledQuantity, conversions),
                },
                {
                  label: 'Remaining',
                  value: formatBaseQuantityWithBestUnits(String(remaining), conversions),
                },
                {
                  label: 'Acknowledged',
                  value: formatBaseQuantityWithBestUnits(
                    line.acknowledgedQuantity ?? '0',
                    conversions,
                  ),
                },
              ]}
            />
          );
        },
      },
      { id: 'notes', header: 'Notes', cell: ({ row }) => row.original.notes ?? '-' },
    ];
    if (!showActions) return base;
    return [
      ...base,
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => {
          const line = row.original;
          const remaining = Math.max(
            0,
            Number(line.requestedQuantity) - Number(line.fulfilledQuantity),
          );
          const pendingAck = Math.max(0, Number(line.pendingAcknowledgementQuantity ?? 0));
          const fulfil = canFulfill && remaining > 0;
          const acknowledge = canAcknowledge && pendingAck > 0;
          if (!fulfil && !acknowledge) return '-';
          return (
            <div className="space-y-2">
              {fulfil ? (
                <div className="flex gap-2">
                  <PermissionGuard permissionKey={PermissionKeys.CanFulfillStockRequest}>
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/inventory/stock-requests/fulfill/${request.id}/${line.id}`}>
                        Fulfill
                      </Link>
                    </Button>
                  </PermissionGuard>
                  <PermissionGuard permissionKey={PermissionKeys.CanFulfillStockRequest}>
                    <Button
                      size="sm"
                      onClick={() => onAutoFulfillLine(line.id)}
                      disabled={isAutoFulfilling}
                    >
                      Auto Fulfill
                    </Button>
                  </PermissionGuard>
                </div>
              ) : null}
              {acknowledge ? (
                <PermissionGuard permissionKey={PermissionKeys.CanFulfillStockRequest}>
                  <Button asChild size="sm" variant="secondary">
                    <Link to={`/inventory/stock-requests/acknowledge/${request.id}/${line.id}`}>
                      Acknowledge Receipt
                    </Link>
                  </Button>
                </PermissionGuard>
              ) : null}
            </div>
          );
        },
      },
    ];
  }, [
    productById,
    showActions,
    canFulfill,
    canAcknowledge,
    request.id,
    isAutoFulfilling,
    onAutoFulfillLine,
  ]);

  return (
    <section aria-labelledby="stock-request-lines" className="space-y-2">
      <h2 id="stock-request-lines" className="text-sm font-semibold">
        Request lines
      </h2>
      <ClientDataTable
        label="Request lines"
        tableId="stock-request-lines"
        columns={columns}
        getRowId={lineId}
        rows={request.lines ?? []}
        emptyTitle="No request lines"
      />
    </section>
  );
}
