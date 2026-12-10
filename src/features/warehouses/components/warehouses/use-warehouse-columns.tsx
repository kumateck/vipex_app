import { useMemo } from 'react';
import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { Warehouse } from '../../api/warehouses.api';

interface Options {
  branchName: (row: Warehouse) => string;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (row: Warehouse) => void;
  onDelete: (row: Warehouse) => void;
}

/** Warehouse (name, description), Branch, Status and the row actions. */
export function useWarehouseColumns({
  branchName,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: Options) {
  return useMemo<VxColumnDef<Warehouse>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Warehouse',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.name, strong: true },
              { label: 'Description', value: row.original.description },
            ]}
          />
        ),
      },
      { id: 'branch', header: 'Branch', accessorFn: branchName },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (row) => (row.active ? 'Active' : 'Inactive'),
        cell: ({ row }) => (
          <StatusBadge tone={row.original.active ? 'success' : 'neutral'}>
            {row.original.active ? 'Active' : 'Inactive'}
          </StatusBadge>
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label="Warehouse actions"
                size="icon"
                variant="outline"
                className="h-8 w-8"
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {canUpdate ? (
                <DropdownMenuItem onClick={() => onEdit(row.original)}>Edit</DropdownMenuItem>
              ) : null}
              {canDelete ? (
                <DropdownMenuItem variant="destructive" onClick={() => onDelete(row.original)}>
                  Delete
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [branchName, canDelete, canUpdate, onDelete, onEdit],
  );
}
