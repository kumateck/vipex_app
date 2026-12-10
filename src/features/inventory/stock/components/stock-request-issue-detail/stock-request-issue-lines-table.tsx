import { useMemo } from 'react';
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
  notes?: string | null;
};

type ProductUnitConversion = {
  unitOfMeasure: number;
  factorToBase: string | number;
};

type ProductLookup = {
  name?: string | null;
  unitOfMeasure?: number | null;
  unitConversions?: ProductUnitConversion[] | null;
};

type StockRequestIssueLinesTableProps = {
  lines: StockRequestLine[];
  productById: Map<string, ProductLookup>;
  issueBaseByLineId: Record<string, number>;
  getAvailableBaseForLine: (line: StockRequestLine) => number;
  canFulfill: boolean;
  canSubmit: boolean;
  isSubmitting: boolean;
  onOpenFulfillDialog: (lineId: string) => void;
  onSubmitIssue: () => void;
};

const lineId = (line: StockRequestLine) => line.id;

function conversionsFor(product?: ProductLookup) {
  return (product?.unitConversions ?? []).map((item) => ({
    unitOfMeasure: item.unitOfMeasure,
    factorToBase: Number(item.factorToBase),
  }));
}

export function StockRequestIssueLinesTable({
  lines,
  productById,
  issueBaseByLineId,
  getAvailableBaseForLine,
  canFulfill,
  canSubmit,
  isSubmitting,
  onOpenFulfillDialog,
  onSubmitIssue,
}: StockRequestIssueLinesTableProps) {
  const columns = useMemo<VxColumnDef<StockRequestLine>[]>(
    () => [
      {
        id: 'product',
        accessorFn: (line) => productById.get(line.productId)?.name ?? line.productId,
        header: 'Product',
        enableHiding: false,
      },
      {
        // Request group: requested, fulfilled, remaining and acknowledged.
        id: 'request',
        header: 'Request',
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
      {
        // Issue group: what can be issued now and what this issue will send.
        id: 'issue',
        header: 'Issue',
        cell: ({ row }) => {
          const line = row.original;
          const conversions = conversionsFor(productById.get(line.productId));
          const issueBase = Math.max(0, issueBaseByLineId[line.id] ?? 0);
          return (
            <StackedCell
              className="min-w-40"
              lines={[
                {
                  label: 'Available',
                  value: formatBaseQuantityWithBestUnits(
                    String(getAvailableBaseForLine(line)),
                    conversions,
                  ),
                },
                {
                  label: 'This issue',
                  value:
                    issueBase > 0
                      ? formatBaseQuantityWithBestUnits(String(issueBase), conversions)
                      : '-',
                  strong: issueBase > 0,
                },
              ]}
            />
          );
        },
      },
      { id: 'notes', header: 'Notes', cell: ({ row }) => row.original.notes ?? '-' },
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
          if (!canFulfill || remaining <= 0) return '-';
          const availableBase = getAvailableBaseForLine(line);
          const issueBase = Math.max(0, issueBaseByLineId[line.id] ?? 0);
          return (
            <PermissionGuard permissionKey={PermissionKeys.CanFulfillStockRequest}>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onOpenFulfillDialog(line.id)}
                disabled={availableBase <= 0 && issueBase <= 0}
              >
                Fulfill
              </Button>
            </PermissionGuard>
          );
        },
      },
    ],
    [productById, issueBaseByLineId, getAvailableBaseForLine, canFulfill, onOpenFulfillDialog],
  );

  return (
    <section aria-labelledby="stock-request-issue-lines" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="stock-request-issue-lines" className="text-sm font-semibold">
          Request lines
        </h2>
        <PermissionGuard permissionKey={PermissionKeys.CanFulfillStockRequest}>
          <Button onClick={onSubmitIssue} disabled={!canSubmit || isSubmitting || !canFulfill}>
            Submit issue
          </Button>
        </PermissionGuard>
      </div>
      <ClientDataTable
        label="Request lines"
        tableId="stock-request-issue-lines"
        columns={columns}
        getRowId={lineId}
        rows={lines}
        emptyTitle="No request lines"
      />
    </section>
  );
}
