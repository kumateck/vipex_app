import { StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import type {
  FleetTripCrew,
  FleetTripEvent,
  FleetTripStatusUpdate,
  FleetTripTelemetryPoint,
} from '../../api/fleet-transport.api';
import { checkEventLabel, tripUpdateLabel } from '../../utils/fleet-trip-records';

const speed = (value: number | null) => (typeof value === 'number' ? `${value} km/h` : '-');

export const CREW_COLUMNS: VxColumnDef<FleetTripCrew>[] = [
  { id: 'name', accessorKey: 'employeeName', header: 'Name', enableHiding: false },
  { id: 'role', accessorKey: 'role', header: 'Role' },
  {
    id: 'assignedAt',
    accessorKey: 'assignedAt',
    header: 'Assigned',
    cell: ({ row }) => tableDateTime(row.original.assignedAt),
  },
];

export const EVENT_COLUMNS: VxColumnDef<FleetTripEvent>[] = [
  {
    id: 'event',
    accessorKey: 'occurredAt',
    header: 'Event',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        className="min-w-44"
        lines={[
          { label: 'Type', value: checkEventLabel(row.original.eventType), strong: true },
          { label: 'At', value: tableDateTime(row.original.occurredAt) },
          { label: 'Location', value: row.original.locationLabel },
        ]}
      />
    ),
  },
  {
    id: 'recorded',
    header: 'Recorded',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Odometer', value: row.original.odometerKm },
          { label: 'By', value: row.original.createdByName ?? row.original.createdBy },
        ]}
      />
    ),
  },
  { id: 'note', header: 'Note', cell: ({ row }) => row.original.note ?? '-' },
];

export const STATUS_UPDATE_COLUMNS: VxColumnDef<FleetTripStatusUpdate>[] = [
  {
    id: 'status',
    accessorFn: (row) => tripUpdateLabel(row.statusType),
    header: 'Status',
    enableHiding: false,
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
  { id: 'note', header: 'Note', cell: ({ row }) => row.original.note ?? '-' },
];

export const TELEMETRY_COLUMNS: VxColumnDef<FleetTripTelemetryPoint>[] = [
  {
    id: 'sampledAt',
    accessorKey: 'sampledAt',
    header: 'Sampled',
    enableHiding: false,
    cell: ({ row }) => tableDateTime(row.original.sampledAt),
  },
  {
    id: 'position',
    header: 'Position',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Lat', value: row.original.latitude },
          { label: 'Lng', value: row.original.longitude },
        ]}
      />
    ),
  },
  {
    id: 'speed',
    accessorKey: 'speedKph',
    header: 'Speed',
    cell: ({ row }) => speed(row.original.speedKph),
  },
];
