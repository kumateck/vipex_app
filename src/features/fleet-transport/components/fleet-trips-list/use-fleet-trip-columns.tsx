import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { FleetTrip } from '../../api/fleet-transport.api';
import { statusOf, TRIP_STATUS } from '../../utils/fleet-labels';

const isStartAllowed = (trip: FleetTrip) => trip.status === 0;
const isCloseAllowed = (trip: FleetTrip) => trip.status === 1;

/** Trip no., Assignment (vehicle, driver, route), Period (planned start, end), status, processes. */
export function useFleetTripColumns() {
  return useMemo<VxColumnDef<FleetTrip>[]>(
    () => [
      { accessorKey: 'tripNo', header: 'Trip no.', enableHiding: false },
      {
        id: 'assignment',
        header: 'Assignment',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Vehicle',
                value: row.original.vehiclePlateNumber ?? row.original.vehicleId,
                strong: true,
              },
              {
                label: 'Driver',
                value: row.original.driverEmployeeName ?? row.original.driverEmployeeId,
              },
              { label: 'Route', value: row.original.routePlanName },
            ]}
          />
        ),
      },
      {
        id: 'period',
        header: 'Period',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-44"
            lines={[
              { label: 'Planned start', value: tableDateTime(row.original.plannedStartAt) },
              { label: 'Planned end', value: tableDateTime(row.original.plannedEndAt) },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = statusOf(TRIP_STATUS, row.original.status);
          return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
        },
      },
      {
        id: 'processes',
        header: 'Processes',
        enableHiding: false,
        cell: ({ row }) => {
          const trip = row.original;
          return (
            <div className="flex gap-2">
              <Button asChild size="sm" variant="outline">
                <Link to={`/fleet-transport/trips/view/${trip.id}`}>View</Link>
              </Button>
              <PermissionGuard permissionKey={PermissionKeys.CanAssignFleetTripCrew}>
                <Button asChild size="sm" variant="outline">
                  <Link to={`/fleet-transport/trips/crew/${trip.id}`}>Crew</Link>
                </Button>
              </PermissionGuard>
              <PermissionGuard permissionKey={PermissionKeys.CanStartFleetTrip}>
                {isStartAllowed(trip) ? (
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/fleet-transport/trips/start/${trip.id}`}>Start</Link>
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" disabled>
                    Start
                  </Button>
                )}
              </PermissionGuard>
              <PermissionGuard permissionKey={PermissionKeys.CanCloseFleetTrip}>
                {isCloseAllowed(trip) ? (
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/fleet-transport/trips/close/${trip.id}`}>Close</Link>
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" disabled>
                    Close
                  </Button>
                )}
              </PermissionGuard>
            </div>
          );
        },
      },
    ],
    [],
  );
}
