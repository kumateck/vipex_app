import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { StackedCell, tableDateTime, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { FleetTrip } from '../../api/fleet-transport.api';
import type { DispatchWarning } from '../../hooks/use-fleet-dispatch-board';
import { statusOf, TRIP_STATUS } from '../../utils/fleet-labels';

const assignmentCell = (trip: FleetTrip) => (
  <StackedCell
    lines={[
      { label: 'Vehicle', value: trip.vehiclePlateNumber ?? trip.vehicleId, strong: true },
      { label: 'Driver', value: trip.driverEmployeeName ?? trip.driverEmployeeId },
    ]}
  />
);

export const WARNING_COLUMNS: VxColumnDef<DispatchWarning>[] = [
  {
    id: 'tripNo',
    accessorFn: (row) => row.trip.tripNo,
    header: 'Trip no.',
    enableHiding: false,
  },
  {
    id: 'warning',
    accessorKey: 'kind',
    header: 'Warning',
    cell: ({ row }) =>
      row.original.kind === 'route' ? (
        <StatusBadge tone="warning">Route assignment missing</StatusBadge>
      ) : (
        <StackedCell
          lines={[
            {
              label: 'Issue',
              value: <StatusBadge tone="warning">Schedule is incomplete</StatusBadge>,
            },
            { label: 'Fix', value: 'Planned start/end must be filled for dispatch planning.' },
          ]}
        />
      ),
  },
  {
    id: 'assignment',
    header: 'Assignment',
    cell: ({ row }) => assignmentCell(row.original.trip),
  },
];

export const ACTIVE_TRIP_COLUMNS: VxColumnDef<FleetTrip>[] = [
  { id: 'tripNo', accessorKey: 'tripNo', header: 'Trip no.', enableHiding: false },
  {
    id: 'status',
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = statusOf(TRIP_STATUS, row.original.status);
      return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
    },
  },
  { id: 'assignment', header: 'Assignment', cell: ({ row }) => assignmentCell(row.original) },
  {
    id: 'route',
    accessorKey: 'startedAt',
    header: 'Route',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-44"
        lines={[
          { label: 'Route', value: row.original.routePlanName ?? 'Unassigned' },
          { label: 'Started', value: tableDateTime(row.original.startedAt) },
        ]}
      />
    ),
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    enableHiding: false,
    cell: ({ row }) => (
      <RowActionsCell
        label="Trip actions"
        primary={
          <Button asChild size="sm" variant="outline">
            <Link to={`/fleet-transport/trips/view/${row.original.id}`}>Trip detail</Link>
          </Button>
        }
        actions={[{ label: 'Live status', href: '/fleet-transport/dispatch/live-status' }]}
      />
    ),
  },
];
