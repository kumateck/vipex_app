import { useMemo, useState } from 'react';
import { useListBranchOptionsQuery } from '@/features/branches';
import { ALL } from '@/shared/layout';
import {
  useGetFleetTripQuery,
  useGetFleetTripTimelineQuery,
  useListFleetTripsQuery,
  type FleetTrip,
} from '../api/fleet-transport.api';
import type { FleetTimelineItem } from '../utils/fleet-timeline';

const NO_TRIPS: FleetTrip[] = [];
const NO_EVENTS: FleetTimelineItem[] = [];

export type FleetTimelineRow = FleetTimelineItem & { rowId: string };

/** In-progress trips by branch, and the selected trip with its operational (non-telemetry) events. */
export function useFleetDispatchLiveStatus() {
  const [branchId, setBranchId] = useState(ALL);
  const [tripId, setTripId] = useState('');
  const { data: branches = [] } = useListBranchOptionsQuery();
  const trips = useListFleetTripsQuery({ pageSize: 200, filters: { status: 1 } });
  const trip = useGetFleetTripQuery(tripId, { skip: !tripId });
  const timeline = useGetFleetTripTimelineQuery({ id: tripId }, { skip: !tripId });

  const tripRows = trips.data?.data ?? NO_TRIPS;
  const tripOptions = useMemo(
    () =>
      tripRows
        .filter((item) => branchId === ALL || item.branchId === branchId)
        .map((item) => ({
          value: item.id,
          label: `${item.tripNo} - ${item.vehiclePlateNumber ?? item.vehicleId}`,
        })),
    [tripRows, branchId],
  );
  const branchOptions = useMemo(
    () => branches.map((branch) => ({ value: branch.id, label: branch.name })),
    [branches],
  );
  const timelineRows = timeline.data ?? NO_EVENTS;
  const events = useMemo(
    () =>
      timelineRows
        .filter((item) => item.kind !== 'telemetry')
        .map((item, index) => ({ ...item, rowId: `${item.kind}-${item.occurredAt}-${index}` })),
    [timelineRows],
  );

  return {
    branchId,
    setBranchId,
    branchOptions,
    tripId,
    setTripId,
    tripOptions,
    trip: tripId ? trip.data : undefined,
    events,
    latestEvent: events[0] ?? null,
    tripsError: trips.error,
    retryTrips: trips.refetch,
    timeline,
  };
}
