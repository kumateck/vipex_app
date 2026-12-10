import { Button } from '@/components/ui/button';
import { StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import type { RouteQueueTrip } from '../../hooks/use-fleet-route-assignment';

const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

/** Route queue columns; the action picks the trip into the assignment form. */
export function routeQueueColumns(onPick: (id: string) => void): VxColumnDef<RouteQueueTrip>[] {
  return [
    { id: 'tripNo', accessorKey: 'tripNo', header: 'Trip no.', enableHiding: false },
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
          ]}
        />
      ),
    },
    {
      id: 'route',
      accessorKey: 'plannedStartAt',
      header: 'Route',
      cell: ({ row }) => (
        <StackedCell
          className="min-w-44"
          lines={[
            { label: 'Route', value: row.original.routePlanName ?? 'Unassigned' },
            { label: 'Planned start', value: tableDateTime(row.original.plannedStartAt) },
          ]}
        />
      ),
    },
    {
      id: 'checks',
      header: 'Checks',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Schedule complete', value: yesNo(row.original.scheduleComplete) },
            { label: 'Vehicle conflict', value: yesNo(row.original.vehicleConflict) },
            { label: 'Driver conflict', value: yesNo(row.original.driverConflict) },
          ]}
        />
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      enableHiding: false,
      cell: ({ row }) => (
        <Button size="sm" variant="outline" onClick={() => onPick(row.original.id)}>
          Assign for this trip
        </Button>
      ),
    },
  ];
}
