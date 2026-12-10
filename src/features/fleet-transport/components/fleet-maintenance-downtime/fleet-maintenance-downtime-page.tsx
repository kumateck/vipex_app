import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { ListPage, StatusBadge } from '@/shared/layout';
import {
  useCloseFleetDowntimeEventMutation,
  useListFleetDowntimeEventsQuery,
  type FleetDowntimeEvent,
} from '../../api/fleet-transport.api';
import { useFleetAction } from '../../hooks/use-fleet-action';
import { durationMinutes } from '../../utils/fleet-labels';

const getRowId = (row: FleetDowntimeEvent) => row.id;

function durationText(event: FleetDowntimeEvent) {
  const minutes = durationMinutes(event.startedAt, event.endedAt);
  return typeof minutes === 'number' ? minutes.toFixed(2) : '-';
}

/** Downtime events (ERP list template): same list, Close downtime on open events as before. */
export function FleetMaintenanceDowntimePage() {
  const query = useListFleetDowntimeEventsQuery();
  const [closeDowntime, { isLoading: closing }] = useCloseFleetDowntimeEventMutation();
  const close = useFleetAction(
    (id: string) => closeDowntime({ id }),
    'Downtime closed',
    'Failed to close downtime',
  );

  const columns = useMemo<VxColumnDef<FleetDowntimeEvent>[]>(
    () => [
      {
        id: 'event',
        accessorKey: 'reason',
        header: 'Event',
        enableHiding: false,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Reason', value: row.original.reason, strong: true },
              {
                label: 'Vehicle',
                value: row.original.vehiclePlateNumber ?? row.original.vehicleId,
              },
            ]}
          />
        ),
      },
      {
        id: 'period',
        accessorKey: 'startedAt',
        header: 'Period',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-44"
            lines={[
              { label: 'Started', value: tableDateTime(row.original.startedAt), strong: true },
              { label: 'Ended', value: tableDateTime(row.original.endedAt) },
              { label: 'Duration (min)', value: durationText(row.original) },
            ]}
          />
        ),
      },
      {
        id: 'status',
        accessorFn: (row) => (row.endedAt ? 'Closed' : 'Open'),
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge tone={row.original.endedAt ? 'neutral' : 'warning'}>
            {row.original.endedAt ? 'Closed' : 'Open'}
          </StatusBadge>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) =>
          row.original.endedAt ? null : (
            <Button
              size="sm"
              variant="outline"
              disabled={closing}
              onClick={() => void close(row.original.id)}
            >
              Close downtime
            </Button>
          ),
      },
    ],
    [closing, close],
  );

  return (
    <ListPage
      title="Downtime events"
      description="Time vehicles spent off the road, open and closed."
      back={{ to: '/fleet-transport/maintenance', label: 'Maintenance dashboard' }}
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/fleet-transport/maintenance/downtime/workflows">RCA Workflows</Link>
          </Button>
          <Button asChild>
            <Link to="/fleet-transport/maintenance/downtime/new">Start Downtime</Link>
          </Button>
        </>
      }
    >
      <ClientDataTable
        label="Downtime events"
        tableId="fleet-downtime"
        columns={columns}
        getRowId={getRowId}
        rows={query.data}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Downtime events could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle="No downtime events"
      />
    </ListPage>
  );
}
