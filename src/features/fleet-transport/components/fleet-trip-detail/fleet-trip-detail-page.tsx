import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { DetailPage, StatusBadge } from '@/shared/layout';
import type { FleetTripCrew } from '../../api/fleet-transport.api';
import { useFleetTripDetail } from '../../hooks/use-fleet-trip-detail';
import { useFleetTripRecords } from '../../hooks/use-fleet-trip-records';
import { statusOf, TRIP_STATUS } from '../../utils/fleet-labels';
import { TripCheckEventsTab } from './trip-check-events-tab';
import { CREW_COLUMNS } from './trip-detail-columns';
import { TripLiveTab } from './trip-live-tab';
import { TripOverviewTab } from './trip-overview-tab';

const crewId = (row: FleetTripCrew) => row.employeeId;

/** Trip detail: overview and route, crew, check events, and live status with telemetry. */
export function FleetTripDetailPage() {
  const detail = useFleetTripDetail();
  const records = useFleetTripRecords(detail.tripId);
  const { tripId, crew } = detail;
  const trip = detail.trip.data;
  const status = trip ? statusOf(TRIP_STATUS, trip.status) : null;

  return (
    <DetailPage
      title={`Trip: ${trip?.tripNo ?? tripId}`}
      status={status ? <StatusBadge tone={status.tone}>{status.label}</StatusBadge> : undefined}
      back={{ to: '/fleet-transport/trips', label: 'Trips' }}
      loading={detail.trip.isLoading}
      error={detail.trip.error}
      onRetry={detail.trip.refetch}
      actions={
        <>
          {trip?.status === 0 ? (
            <Button asChild variant="outline">
              <Link to={`/fleet-transport/trips/start/${tripId}`}>Start process</Link>
            </Button>
          ) : null}
          {trip?.status === 1 ? (
            <Button asChild variant="outline">
              <Link to={`/fleet-transport/trips/close/${tripId}`}>Close process</Link>
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <Link to={`/fleet-transport/trips/crew/${tripId}`}>Crew process</Link>
          </Button>
        </>
      }
      tabs={
        trip
          ? [
              {
                value: 'overview',
                label: 'Overview',
                content: (
                  <TripOverviewTab
                    trip={trip}
                    routeOptions={detail.routeOptions}
                    assigningRoute={detail.assigningRoute}
                    onAssignRoute={detail.onAssignRoute}
                  />
                ),
              },
              {
                value: 'crew',
                label: 'Crew',
                content: (
                  <ClientDataTable
                    label="Trip crew"
                    tableId="fleet-trip-crew"
                    columns={CREW_COLUMNS}
                    getRowId={crewId}
                    rows={crew.data}
                    loading={crew.isLoading}
                    error={crew.error ? 'Crew could not be loaded.' : null}
                    onRetry={crew.refetch}
                    emptyTitle="No crew assigned"
                  />
                ),
              },
              {
                value: 'events',
                label: 'Check events',
                content: (
                  <TripCheckEventsTab
                    events={detail.events}
                    records={records}
                    inProgress={detail.inProgress}
                  />
                ),
              },
              {
                value: 'live',
                label: 'Live status & telemetry',
                content: <TripLiveTab detail={detail} records={records} />,
              },
            ]
          : undefined
      }
    >
      {!detail.trip.isLoading && !trip ? (
        <p className="text-muted-foreground text-sm">Trip not found.</p>
      ) : null}
    </DetailPage>
  );
}
