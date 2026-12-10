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
import { PermissionKeys } from '@/shared/permissions/constants';
import type { Location } from '../types/location.types';

export function createLocationColumns(): VxColumnDef<Location>[] {
  return [
    {
      accessorKey: 'name',
      id: 'locationName',
      header: 'Location',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Name', value: row.original.name, strong: true },
            { label: 'Code', value: row.original.locationCode },
            { label: 'Booking prefix', value: row.original.bookingPrefix ?? 'Pending' },
          ]}
        />
      ),
    },
    {
      accessorFn: (row) => row.branch?.name ?? 'Unknown branch',
      id: 'branchName',
      header: 'Branch',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Name', value: row.original.branch?.name ?? 'Unknown branch', strong: true },
            { label: 'Code', value: row.original.branchCode },
          ]}
        />
      ),
    },
    {
      accessorKey: 'telephone',
      header: 'Telephone',
      cell: ({ row }) => row.original.telephone || '—',
    },
    {
      id: 'canSend',
      header: 'Services',
      accessorFn: (row) => (row.canSend === false ? 'No' : 'Yes'),
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Sending', value: row.original.canSend === false ? 'No' : 'Yes' },
            { label: 'Receiving', value: row.original.canReceive === false ? 'No' : 'Yes' },
          ]}
        />
      ),
    },
    {
      id: 'actions',
      header: 'Action',
      size: 70,
      enableSorting: false,
      cell: ({ row }) => (
        <PermissionGuard permissionKey={PermissionKeys.CanUpdateLocations}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label="Location actions"
                variant="outline"
                size="icon"
                className="h-8 w-8"
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to={`/locations/edit/${row.original.id}`}>Edit</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </PermissionGuard>
      ),
    },
  ];
}
