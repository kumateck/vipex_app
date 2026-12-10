import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import type {
  InventoryReorderPolicy,
  ReorderSuggestion,
} from '@/features/inventory/stock/types/inventory-stock.types';
import { locationTypeLabel, thresholdSourceLabel } from '../../utils/inventory-status-labels';

const qty = (value: string) => formatBaseQuantityWithBestUnits(value, undefined);

export const POLICY_COLUMNS: VxColumnDef<InventoryReorderPolicy>[] = [
  {
    id: 'product',
    accessorFn: (row) => row.productName || row.productId,
    header: 'Product',
    enableHiding: false,
  },
  {
    // Scope group: branch, location type and any location override.
    id: 'scope',
    header: 'Scope',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-44"
        lines={[
          {
            label: 'Branch',
            value: row.original.branchName || row.original.branchId,
            strong: true,
          },
          { label: 'Type', value: locationTypeLabel(row.original.locationType) },
          { label: 'Location', value: row.original.locationName || 'Branch+type default' },
        ]}
      />
    ),
  },
  {
    // Levels group: reorder point and target.
    id: 'levels',
    header: 'Levels',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Reorder point', value: row.original.reorderPoint },
          { label: 'Target', value: row.original.targetLevel },
        ]}
      />
    ),
  },
  {
    id: 'active',
    accessorKey: 'active',
    header: 'Active',
    cell: ({ row }) => (row.original.active ? 'Yes' : 'No'),
  },
];

export const SUGGESTION_COLUMNS: VxColumnDef<ReorderSuggestion>[] = [
  {
    // Item group: product, SKU, location and its type.
    id: 'item',
    accessorKey: 'productName',
    header: 'Item',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        className="min-w-48"
        lines={[
          { label: 'Product', value: row.original.productName, strong: true },
          { label: 'SKU', value: row.original.productSku },
          { label: 'Location', value: row.original.locationName },
          { label: 'Type', value: locationTypeLabel(row.original.locationType) },
        ]}
      />
    ),
  },
  {
    // Quantity group: current, reorder point, target and the quantity to order.
    id: 'quantity',
    header: 'Quantity',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-40"
        lines={[
          { label: 'Current', value: qty(row.original.currentQuantity) },
          { label: 'Reorder point', value: qty(row.original.minStockLevel) },
          { label: 'Target', value: qty(row.original.targetLevel) },
          { label: 'Reorder qty', value: qty(row.original.reorderQuantity), strong: true },
        ]}
      />
    ),
  },
  {
    id: 'ruleSource',
    accessorKey: 'thresholdSource',
    header: 'Rule source',
    cell: ({ row }) => thresholdSourceLabel(row.original.thresholdSource),
  },
  {
    id: 'sources',
    header: 'Suggested source',
    enableSorting: false,
    cell: ({ row }) =>
      row.original.suggestedSources.length ? (
        <div className="space-y-1">
          {row.original.suggestedSources.map((source) => (
            <div key={source.locationId} className="text-xs">
              {source.locationName} ({locationTypeLabel(source.locationType)}) -{' '}
              {qty(source.availableQuantity)}
            </div>
          ))}
        </div>
      ) : (
        <span className="text-muted-foreground">No source suggestion</span>
      ),
  },
];
