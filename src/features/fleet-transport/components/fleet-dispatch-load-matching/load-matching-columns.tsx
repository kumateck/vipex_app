import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge, type StatusTone } from '@/shared/layout';
import type {
  FleetDispatchLoadCandidatesResponse,
  FleetTripLoadMatch,
} from '../../api/fleet-transport.api';

export type LoadCandidate = FleetDispatchLoadCandidatesResponse['data'][number];

export const LOAD_STATUS: Record<number, { label: string; tone: StatusTone }> = {
  0: { label: 'Assigned', tone: 'info' },
  1: { label: 'Loaded', tone: 'warning' },
  2: { label: 'Unloaded', tone: 'success' },
  3: { label: 'Cancelled', tone: 'neutral' },
};
export const LOAD_STATUS_OPTIONS = Object.entries(LOAD_STATUS).map(([value, s]) => ({
  value,
  label: s.label,
}));

/** Candidate parcels for a trip; the action opens the assign page for that parcel. */
export function candidateColumns(tripId: string): VxColumnDef<LoadCandidate>[] {
  return [
    {
      id: 'parcel',
      accessorFn: (row) => row.bookingCode ?? row.parcelId,
      header: 'Parcel',
      enableHiding: false,
    },
    {
      id: 'movement',
      header: 'Movement',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Source', value: row.original.sourceId },
            { label: 'Destination', value: row.original.destinationId },
            {
              label: 'Route aligned',
              value:
                row.original.routeAligned === null ? '-' : row.original.routeAligned ? 'Yes' : 'No',
            },
          ]}
        />
      ),
    },
    {
      id: 'assignment',
      header: 'Assignment',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Active trip', value: row.original.activeTripId },
            { label: 'Blocked', value: row.original.assignmentBlockedReason ?? 'No' },
          ]}
        />
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      enableHiding: false,
      cell: ({ row }) =>
        row.original.assignedToAnotherTrip ? (
          <Button size="sm" variant="outline" disabled>
            Assigned elsewhere
          </Button>
        ) : (
          <Button asChild size="sm" variant="outline">
            <Link
              to={`/fleet-transport/dispatch/load-matching/new?tripId=${encodeURIComponent(tripId)}&parcelId=${encodeURIComponent(row.original.parcelId)}`}
            >
              Open assign page
            </Link>
          </Button>
        ),
    },
  ];
}

/** Load rows with the same Mark loaded / Mark unloaded / Cancel steps as before. */
export function matchColumns(
  busy: boolean,
  onMark: (id: string, status: number) => void,
): VxColumnDef<FleetTripLoadMatch>[] {
  return [
    {
      id: 'parcel',
      accessorFn: (row) => row.bookingCode ?? row.parcelId,
      header: 'Parcel',
      enableHiding: false,
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const s = LOAD_STATUS[row.original.status] ?? { label: 'Unknown', tone: 'neutral' };
        return <StatusBadge tone={s.tone}>{s.label}</StatusBadge>;
      },
    },
    {
      id: 'matched',
      accessorKey: 'matchedAt',
      header: 'Matched',
      cell: ({ row }) => (
        <StackedCell
          className="min-w-44"
          lines={[
            { label: 'At', value: tableDateTime(row.original.matchedAt) },
            { label: 'Note', value: row.original.note },
          ]}
        />
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      enableHiding: false,
      cell: ({ row }) => {
        const { id, status } = row.original;
        return (
          <div className="flex flex-wrap gap-2">
            {status === 0 ? (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => onMark(id, 1)}>
                Mark loaded
              </Button>
            ) : null}
            {status === 1 ? (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => onMark(id, 2)}>
                Mark unloaded
              </Button>
            ) : null}
            {status !== 2 && status !== 3 ? (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => onMark(id, 3)}>
                Cancel
              </Button>
            ) : null}
          </div>
        );
      },
    },
  ];
}
