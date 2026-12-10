import { formatDateTime } from '@/lib/dates';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { stockAdjustmentReasonLabelByValue } from '../constants/stock-options';
import type { StockAdjustment } from '../types/inventory-stock.types';

export function createStockAdjustmentColumns(
  productNameById?: ReadonlyMap<string, string>,
  locationNameById?: ReadonlyMap<string, string>,
): VxColumnDef<StockAdjustment>[] {
  return [
    {
      // Item group (product, location): sorts by product name, as the old Product column did.
      accessorFn: (row) => productNameById?.get(row.productId) ?? 'Unknown product',
      id: 'productName',
      header: 'Item',
      enableHiding: false,
      cell: ({ row, getValue }) => (
        <StackedCell
          lines={[
            { label: 'Product', value: String(getValue()), strong: true },
            {
              label: 'Location',
              value: locationNameById?.get(row.original.locationId) ?? 'Unknown location',
            },
          ]}
        />
      ),
    },
    {
      accessorFn: (row) => stockAdjustmentReasonLabelByValue.get(row.reason) ?? String(row.reason),
      id: 'reason',
      header: 'Reason',
    },
    {
      accessorKey: 'quantityChange',
      header: 'Qty change',
    },
    {
      accessorKey: 'createdAt',
      header: 'Created',
      cell: ({ row }) => (row.original.createdAt ? formatDateTime(row.original.createdAt) : '-'),
    },
  ];
}
