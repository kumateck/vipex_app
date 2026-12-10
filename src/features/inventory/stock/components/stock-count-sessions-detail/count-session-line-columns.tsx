import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { StockCountSessionLine } from '@/features/inventory/stock/types/inventory-stock.types';
import type { StockCountSessionDetailState } from '../../hooks/use-stock-count-session-detail';

/** Count lines: quantities grouped, editable count and reason while the session is a draft. */
export function countSessionLineColumns(
  state: StockCountSessionDetailState,
  productName: (id: string) => string,
): VxColumnDef<StockCountSessionLine>[] {
  const disabled = state.updatingLine || !state.editable;
  return [
    {
      id: 'product',
      accessorFn: (row) => productName(row.productId),
      header: 'Product',
      enableHiding: false,
    },
    {
      // Quantity group: system and variance.
      id: 'quantity',
      header: 'Quantity',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'System', value: row.original.systemQuantity, strong: true },
            { label: 'Variance', value: row.original.varianceQuantity },
          ]}
        />
      ),
    },
    {
      id: 'counted',
      header: 'Counted Qty',
      enableSorting: false,
      cell: ({ row }) => (
        <Input
          className="w-36"
          type="number"
          min={0}
          aria-label="Counted quantity"
          value={state.countedDraftByLine[row.original.id] ?? row.original.countedQuantity}
          disabled={disabled}
          onChange={(event) => state.setCountedDraft(row.original.id, event.target.value)}
        />
      ),
    },
    {
      id: 'actions',
      header: 'Action',
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <div className="min-w-56 space-y-2">
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => state.onQuickMatch(row.original.id, row.original.systemQuantity)}
            >
              Match System
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => state.onManualUpdate(row.original.id, row.original.systemQuantity)}
            >
              Save Count
            </Button>
          </div>
          <Input
            placeholder="Variance reason (if required)"
            aria-label="Variance reason"
            value={state.reasonDraftByLine[row.original.id] ?? ''}
            disabled={disabled}
            onChange={(event) => state.setReasonDraft(row.original.id, event.target.value)}
          />
        </div>
      ),
    },
  ];
}
