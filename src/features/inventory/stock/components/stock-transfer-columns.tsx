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
import { PermissionKeys } from '@/shared/permissions/constants';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { StockTransfer } from '../types/inventory-stock.types';
import { stockTransferStatusLabelByValue } from '../constants/stock-options';
import { formatStockQuantity, type ProductConversionsById } from '../utils/stock-quantity';

export function createStockTransferColumns(
  productNameById?: ReadonlyMap<string, string>,
  locationNameById?: ReadonlyMap<string, string>,
  productConversionsById?: ProductConversionsById,
): VxColumnDef<StockTransfer>[] {
  const quantity = (value: string, productId: string) =>
    formatStockQuantity(value, productId, productConversionsById);
  return [
    {
      accessorFn: (row) => productNameById?.get(row.productId) ?? 'Unknown product',
      id: 'productName',
      header: 'Product',
    },
    {
      // Movement group (from, to): sorts by the source, as the old From column did.
      accessorFn: (row) => locationNameById?.get(row.fromLocationId) ?? 'Unknown location',
      id: 'fromLocation',
      header: 'Movement',
      cell: ({ row, getValue }) => (
        <StackedCell
          lines={[
            { label: 'From', value: String(getValue()), strong: true },
            {
              label: 'To',
              value: locationNameById?.get(row.original.toLocationId) ?? 'Unknown location',
              strong: true,
            },
          ]}
        />
      ),
    },
    {
      // Quantity group (requested, fulfilled, remaining): sorts by the requested quantity.
      accessorKey: 'quantity',
      header: 'Quantity',
      cell: ({ row }) => {
        const transfer = row.original;
        const remaining = String(
          Math.max(0, Number(transfer.quantity) - Number(transfer.fulfilledQuantity)),
        );
        return (
          <StackedCell
            className="min-w-36"
            lines={[
              { label: 'Requested', value: quantity(transfer.quantity, transfer.productId) },
              {
                label: 'Fulfilled',
                value: quantity(transfer.fulfilledQuantity, transfer.productId),
              },
              { label: 'Remaining', value: quantity(remaining, transfer.productId), strong: true },
            ]}
          />
        );
      },
    },
    {
      accessorFn: (row) => stockTransferStatusLabelByValue.get(row.status) ?? String(row.status),
      id: 'status',
      header: 'Status',
    },
    {
      accessorKey: 'createdAt',
      header: 'Created',
      cell: ({ row }) => (row.original.createdAt ? formatDateTime(row.original.createdAt) : '-'),
    },
    {
      id: 'actions',
      header: 'Action',
      size: 70,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <PermissionGuard permissionKey={PermissionKeys.CanUpdateStockTransfer}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label="Transfer actions"
                variant="outline"
                size="icon"
                className="h-8 w-8"
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to={`/inventory/stock-transfers/receive/${row.original.id}`}>
                  Receive / Acknowledge
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to={`/inventory/stock-transfers/edit/${row.original.id}`}>Edit</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </PermissionGuard>
      ),
    },
  ];
}
