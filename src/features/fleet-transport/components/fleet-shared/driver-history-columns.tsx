import { StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { FleetComplianceIncident, FleetShiftRoster } from '../../api/fleet-transport.api';
import { rosterStatusLabel } from '../../utils/fleet-labels';

const incidentType = (value: number) => (value === 0 ? 'Violation' : 'Accident');

/** Incident columns shared by driver incident history and driver compliance. */
export const DRIVER_INCIDENT_COLUMNS: VxColumnDef<FleetComplianceIncident>[] = [
  {
    id: 'incident',
    accessorFn: (row) => incidentType(row.incidentType),
    header: 'Incident',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Type', value: incidentType(row.original.incidentType), strong: true },
          { label: 'Severity', value: String(row.original.severity) },
        ]}
      />
    ),
  },
  {
    id: 'occurred',
    accessorKey: 'occurredAt',
    header: 'Occurred',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-44"
        lines={[
          { label: 'At', value: tableDateTime(row.original.occurredAt), strong: true },
          { label: 'Location', value: row.original.locationLabel },
        ]}
      />
    ),
  },
  {
    id: 'details',
    header: 'Details',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-56"
        lines={[
          { label: 'Description', value: row.original.description },
          { label: 'Action', value: row.original.actionTaken },
        ]}
      />
    ),
  },
  {
    id: 'status',
    accessorKey: 'caseStatus',
    header: 'Status',
    cell: ({ row }) => (
      <StatusBadge tone={row.original.caseStatus === 'open' ? 'warning' : 'success'}>
        {row.original.caseStatus === 'open' ? 'Open' : 'Resolved'}
      </StatusBadge>
    ),
  },
];

/** Roster columns shared by driver roster history and driver compliance. */
export const DRIVER_ROSTER_COLUMNS: VxColumnDef<FleetShiftRoster>[] = [
  {
    id: 'shift',
    accessorKey: 'shiftStartAt',
    header: 'Shift',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        className="min-w-44"
        lines={[
          { label: 'Start', value: tableDateTime(row.original.shiftStartAt), strong: true },
          { label: 'End', value: tableDateTime(row.original.shiftEndAt) },
        ]}
      />
    ),
  },
  {
    id: 'assignment',
    accessorFn: (row) => (row.roleType === 0 ? 'Driver' : 'Crew'),
    header: 'Assignment',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Role', value: row.original.roleType === 0 ? 'Driver' : 'Crew', strong: true },
          { label: 'Vehicle', value: row.original.vehiclePlateNumber ?? row.original.vehicleId },
        ]}
      />
    ),
  },
  { id: 'status', accessorFn: (row) => rosterStatusLabel(row.status), header: 'Status' },
];
