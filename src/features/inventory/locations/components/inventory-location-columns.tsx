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
import { InventoryLocationType } from '@/db/schemas/enums';
import type { InventoryLocation } from '../types/inventory-location.types';

const locationTypeLabelByValue = new Map<number, string>([
  [InventoryLocationType.MAIN_STORE, 'Main Store'],
  [InventoryLocationType.BRANCH_STORE, 'Branch Store'],
  [InventoryLocationType.CONSUMPTION_LOCATION, 'Consumption Location'],
]);

export function createInventoryLocationColumns(
  branchNameById?: ReadonlyMap<string, string>,
  parentLocationNameById?: ReadonlyMap<string, string>,
): VxColumnDef<InventoryLocation>[] {
  return [
    {
      // Location group: sorts by name, as the old Name column did.
      accessorKey: 'name',
      id: 'locationName',
      header: 'Location',
      enableHiding: false,
      cell: ({ row }) => {
        const location = row.original;
        return (
          <StackedCell
            lines={[
              { label: 'Name', value: location.name, strong: true },
              {
                label: 'Type',
                value:
                  locationTypeLabelByValue.get(location.locationType) ??
                  String(location.locationType),
              },
              {
                label: 'Branch',
                value:
                  location.branch?.name ??
                  branchNameById?.get(location.branchId) ??
                  'Unknown branch',
              },
              {
                label: 'Parent',
                value: location.parentLocationId
                  ? (parentLocationNameById?.get(location.parentLocationId) ??
                    location.parentLocationId)
                  : null,
              },
            ]}
          />
        );
      },
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row }) => row.original.description ?? '-',
    },
    {
      id: 'actions',
      header: 'Action',
      size: 70,
      enableSorting: false,
      cell: ({ row }) => (
        <PermissionGuard permissionKey={PermissionKeys.CanUpdateInventoryLocation}>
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
                <Link to={`/inventory/locations/edit/${row.original.id}`}>Edit</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </PermissionGuard>
      ),
    },
  ];
}
