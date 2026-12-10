import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage, SummaryStrip } from '@/shared/layout';
import {
  useFleetDispatchLiveStatus,
  type FleetTimelineRow,
} from '../../hooks/use-fleet-dispatch-live-status';
import { statusOf, TRIP_STATUS } from '../../utils/fleet-labels';
import { inferTimelineLabel } from '../../utils/fleet-timeline';
import { FleetPicker } from '../fleet-shared';

const eventId = (row: FleetTimelineRow) => row.rowId;

const COLUMNS: VxColumnDef<FleetTimelineRow>[] = [
  {
    id: 'event',
    accessorFn: (row) => inferTimelineLabel(row),
    header: 'Event',
    enableHiding: false,
  },
  {
    id: 'occurredAt',
    accessorKey: 'occurredAt',
    header: 'Occurred',
    cell: ({ row }) => tableDateTime(row.original.occurredAt),
  },
];

/** Live status of one in-progress trip: current state and operational event timeline. */
export function FleetDispatchLiveStatusPage() {
  const live = useFleetDispatchLiveStatus();
  const { trip } = live;

  return (
    <ListPage
      title="Trip live status"
      description="Operational events for in-progress trips (telemetry is left out)."
      back={{ to: '/fleet-transport/dispatch/board', label: 'Dispatch board' }}
      error={live.tripsError}
      onRetry={live.retryTrips}
      actions={
        trip ? (
          <>
            <Button asChild size="sm" variant="outline">
              <Link to={`/fleet-transport/trips/view/${trip.id}`}>Trip detail</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/fleet-transport/dispatch/check-in">Check-in</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/fleet-transport/dispatch/check-out">Check-out</Link>
            </Button>
          </>
        ) : undefined
      }
      aboveTable={
        trip ? (
          <SummaryStrip
            items={[
              { label: 'Trip', value: trip.tripNo },
              { label: 'State', value: statusOf(TRIP_STATUS, trip.status).label },
              { label: 'Route', value: trip.routePlanName ?? 'Unassigned' },
              { label: 'Vehicle', value: trip.vehiclePlateNumber ?? trip.vehicleId },
              { label: 'Driver', value: trip.driverEmployeeName ?? trip.driverEmployeeId },
              {
                label: 'Latest event',
                value: live.latestEvent ? inferTimelineLabel(live.latestEvent) : 'No updates yet',
              },
            ]}
          />
        ) : null
      }
    >
      <ClientDataTable
        label="Trip event timeline"
        tableId="fleet-dispatch-live-timeline"
        columns={COLUMNS}
        getRowId={eventId}
        rows={live.tripId ? live.events : undefined}
        loading={live.timeline.isLoading}
        error={live.timeline.error ? 'The trip timeline could not be loaded.' : null}
        onRetry={live.timeline.refetch}
        emptyTitle={
          live.tripId
            ? 'No operational timeline items for this trip'
            : 'Select a trip to view current status'
        }
        toolbar={
          <FilterBar>
            <FilterSelect
              label="Branch"
              allLabel="All branches"
              value={live.branchId}
              onChange={live.setBranchId}
              options={live.branchOptions}
            />
            <FleetPicker
              label="Trip"
              placeholder="Select in-progress trip"
              value={live.tripId}
              onChange={live.setTripId}
              options={live.tripOptions}
            />
          </FilterBar>
        }
      />
    </ListPage>
  );
}
