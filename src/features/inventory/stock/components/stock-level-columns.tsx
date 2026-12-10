import { EllipsisVertical } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatDateTime } from '@/lib/dates';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { StockLevel } from '../types/inventory-stock.types';
import { formatStockQuantity, type ProductConversionsById } from '../utils/stock-quantity';

export function createStockLevelColumns(
  productNameById?: ReadonlyMap<string, string>,
  locationNameById?: ReadonlyMap<string, string>,
  productConversionsById?: ProductConversionsById,
): VxColumnDef<StockLevel>[] {
  return [
    {
      // Item group (product, location): sorts by product name, as the old Product column did.
      accessorFn: (row) => productNameById?.get(row.productId) ?? row.productName ?? row.productId,
      id: 'productName',
      header: 'Item',
      enableHiding: false,
      cell: ({ row, getValue }) => (
        <StackedCell
          lines={[
            { label: 'Product', value: String(getValue()), strong: true },
            {
              label: 'Location',
              value:
                locationNameById?.get(row.original.locationId) ??
                row.original.locationName ??
                row.original.locationId,
            },
          ]}
        />
      ),
    },
    {
      accessorKey: 'quantity',
      header: 'Quantity',
      cell: ({ row }) =>
        formatStockQuantity(row.original.quantity, row.original.productId, productConversionsById),
    },
    {
      accessorKey: 'updatedAt',
      header: 'Updated',
      cell: ({ row }) => (row.original.updatedAt ? formatDateTime(row.original.updatedAt) : '-'),
    },
    {
      id: 'actions',
      header: 'Action',
      size: 70,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <PermissionGuard permissionKey={PermissionKeys.CanGetStockLevel}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label="Stock level actions"
                variant="outline"
                size="icon"
                className="h-8 w-8"
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link
                  to={`/inventory/stock-levels/${row.original.productId}/${row.original.locationId}`}
                >
                  View
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </PermissionGuard>
      ),
    },
  ];
}
