import { formatDateTime } from '@/lib/dates';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { stockMovementTypeLabelByValue } from '../constants/stock-options';
import type { StockMovement } from '../types/inventory-stock.types';
import { formatStockQuantity, type ProductConversionsById } from '../utils/stock-quantity';

export function createStockMovementColumns(
  productNameById?: ReadonlyMap<string, string>,
  locationNameById?: ReadonlyMap<string, string>,
  productConversionsById?: ProductConversionsById,
): VxColumnDef<StockMovement>[] {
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
      accessorFn: (row) =>
        stockMovementTypeLabelByValue.get(row.movementType) ?? String(row.movementType),
      id: 'movementType',
      header: 'Type',
    },
    {
      accessorKey: 'quantity',
      header: 'Quantity',
      cell: ({ row }) =>
        formatStockQuantity(row.original.quantity, row.original.productId, productConversionsById),
    },
    {
      accessorKey: 'createdAt',
      header: 'Created',
      cell: ({ row }) => (row.original.createdAt ? formatDateTime(row.original.createdAt) : '-'),
    },
  ];
}
