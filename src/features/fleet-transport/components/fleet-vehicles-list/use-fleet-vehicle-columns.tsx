import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { FleetVehicle } from '../../api/fleet-transport.api';
import { fuelTypeLabel, lifecycleStatusLabel, ownershipTypeLabel } from '../../utils/fleet-labels';

/** Vehicle (plate, model, fuel, ownership), Status (active, lifecycle), insurance, driver, actions. */
export function useFleetVehicleColumns(
  isUpdating: boolean,
  onToggleActive: (vehicle: FleetVehicle) => void,
) {
  return useMemo<VxColumnDef<FleetVehicle>[]>(
    () => [
      {
        id: 'vehicle',
        header: 'Vehicle',
        enableHiding: false,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Plate', value: row.original.plateNumber, strong: true },
              { label: 'Model', value: row.original.model },
              { label: 'Fuel', value: fuelTypeLabel(row.original.fuelType) },
              { label: 'Ownership', value: ownershipTypeLabel(row.original.ownershipType) },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-40"
            lines={[
              {
                label: 'Status',
                value: (
                  <StatusBadge tone={row.original.isActive ? 'success' : 'neutral'}>
                    {row.original.isActive ? 'Active' : 'Inactive'}
                  </StatusBadge>
                ),
              },
              { label: 'Lifecycle', value: lifecycleStatusLabel(row.original.lifecycleStatus) },
            ]}
          />
        ),
      },
      {
        id: 'insurance',
        header: 'Insurance expiry',
        cell: ({ row }) => (
          <span className="tabular-nums">{tableDateTime(row.original.insuranceExpiryAt)}</span>
        ),
      },
      {
        id: 'driver',
        header: 'Driver',
        cell: ({ row }) => row.original.assignedDriverName ?? '-',
      },
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <PermissionGuard permissionKey={PermissionKeys.CanUpdateFleetVehicle}>
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to={`/fleet-transport/vehicles/view/${row.original.id}`}>View</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to={`/fleet-transport/vehicles/edit/${row.original.id}`}>Edit</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to={`/fleet-transport/vehicles/view/${row.original.id}/documents`}>
                  Documents
                </Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isUpdating}
                onClick={() => void onToggleActive(row.original)}
              >
                {row.original.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            </div>
          </PermissionGuard>
        ),
      },
    ],
    [isUpdating, onToggleActive],
  );
}
