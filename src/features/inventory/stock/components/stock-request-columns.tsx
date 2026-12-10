import { StackedCell, type VxColumnDef } from '@/shared/datatable';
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
import { formatDateTime } from '@/lib/date';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { StockRequest } from '../types/inventory-stock.types';
import {
  stockRequestStatusLabelByValue,
  stockRequestTypeLabelByValue,
} from '../constants/stock-options';

export function createStockRequestColumns(
  locationNameById?: ReadonlyMap<string, string>,
): VxColumnDef<StockRequest>[] {
  return [
    {
      // Movement group (requester, requested to): sorts by the requester, as before.
      accessorFn: (row) =>
        locationNameById?.get(row.requesterLocationId) ?? row.requesterLocationId,
      id: 'requesterLocation',
      header: 'Movement',
      enableHiding: false,
      cell: ({ row, getValue }) => (
        <StackedCell
          lines={[
            { label: 'Requester', value: String(getValue()), strong: true },
            {
              label: 'Requested to',
              value: row.original.requestedToLocationId
                ? (locationNameById?.get(row.original.requestedToLocationId) ??
                  row.original.requestedToLocationId)
                : null,
            },
          ]}
        />
      ),
    },
    {
      // Request group (type, lines): sorts by request type, as before.
      accessorFn: (row) =>
        stockRequestTypeLabelByValue.get(row.requestType) ?? String(row.requestType),
      id: 'requestType',
      header: 'Request',
      cell: ({ row, getValue }) => (
        <StackedCell
          className="min-w-32"
          lines={[
            { label: 'Type', value: String(getValue()), strong: true },
            { label: 'Lines', value: String(row.original.lineCount ?? 0) },
          ]}
        />
      ),
    },
    {
      accessorFn: (row) => stockRequestStatusLabelByValue.get(row.status) ?? String(row.status),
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
        <PermissionGuard permissionKey={PermissionKeys.CanGetStockRequest}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label="Request actions"
                variant="outline"
                size="icon"
                className="h-8 w-8"
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to={`/inventory/stock-requests/view/${row.original.id}`}>View</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </PermissionGuard>
      ),
    },
  ];
}
