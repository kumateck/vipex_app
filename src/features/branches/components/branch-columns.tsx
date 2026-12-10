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
import { BRANCH_TYPE_LABELS } from '@/shared/access/constants';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { Branch } from '../types/branch.types';

const BRANCH_ACTION_PERMISSIONS = [
  PermissionKeys.CanUpdateBranches,
  PermissionKeys.CanPrintSelfServiceQrCode,
];

export function createBranchColumns(): VxColumnDef<Branch>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Branch',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Name', value: row.original.name, strong: true },
            { label: 'Code', value: row.original.branchCode },
          ]}
        />
      ),
    },
    {
      accessorKey: 'type',
      header: 'Type',
      cell: ({ row }) => BRANCH_TYPE_LABELS[row.original.type] ?? String(row.original.type),
    },
    {
      accessorKey: 'telephone',
      header: 'Contact',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Telephone', value: row.original.telephone },
            { label: 'Email', value: row.original.email },
          ]}
        />
      ),
    },
    {
      accessorKey: 'address',
      header: 'Address',
      cell: ({ row }) => row.original.address ?? '—',
    },
    {
      id: 'actions',
      header: 'Action',
      size: 70,
      enableSorting: false,
      cell: ({ row }) => (
        <PermissionGuard permissionKey={BRANCH_ACTION_PERMISSIONS} mode="any">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="h-8 w-8">
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <PermissionGuard permissionKey={PermissionKeys.CanUpdateBranches}>
                <DropdownMenuItem asChild>
                  <Link to={`/branches/edit/${row.original.id}`}>Edit</Link>
                </DropdownMenuItem>
              </PermissionGuard>
              <PermissionGuard permissionKey={BRANCH_ACTION_PERMISSIONS} mode="any">
                <DropdownMenuItem asChild>
                  <Link to={`/branches/${row.original.id}/qr-print`}>
                    Print Self-Service QR Code
                  </Link>
                </DropdownMenuItem>
              </PermissionGuard>
            </DropdownMenuContent>
          </DropdownMenu>
        </PermissionGuard>
      ),
    },
  ];
}
