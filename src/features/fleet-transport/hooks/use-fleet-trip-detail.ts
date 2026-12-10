import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useAssignFleetTripRouteMutation,
  useGetFleetTripQuery,
  useListFleetRoutePlansQuery,
  useListFleetTripCrewQuery,
  useListFleetTripEventsQuery,
  useListFleetTripStatusUpdatesQuery,
  useListFleetTripTelemetryPointsQuery,
  type FleetTripTelemetryPoint,
} from '../api/fleet-transport.api';
import { OVERSPEED_KPH } from '../utils/fleet-trip-records';

export const NO_ROUTE = '__none__';
const NO_POINTS: FleetTripTelemetryPoint[] = [];

/** Trip with crew, check events, status updates and the last 50 telemetry points. */
export function useFleetTripDetail() {
  const { id: tripId = '' } = useParams<{ id: string }>();
  const skip = { skip: !tripId };
  const trip = useGetFleetTripQuery(tripId, skip);
  const { data: routePlans = [] } = useListFleetRoutePlansQuery();
  const crew = useListFleetTripCrewQuery({ id: tripId }, skip);
  const events = useListFleetTripEventsQuery({ id: tripId }, skip);
  const statuses = useListFleetTripStatusUpdatesQuery({ id: tripId }, skip);
  const telemetry = useListFleetTripTelemetryPointsQuery({ id: tripId, limit: 50 }, skip);
  const [assignRoute, { isLoading: assigningRoute }] = useAssignFleetTripRouteMutation();

  const points = telemetry.data ?? NO_POINTS;
  const live = useMemo(() => {
    const latest = points[0];
    const overspeed = typeof latest?.speedKph === 'number' && latest.speedKph > OVERSPEED_KPH;
    const idle =
      points.length >= 3 &&
      points.slice(0, 3).every((row) => typeof row.speedKph === 'number' && row.speedKph < 3);
    return { latest, overspeed, idle };
  }, [points]);

  const routeOptions = useMemo(
    () => routePlans.map((route) => ({ value: route.id, label: route.name })),
    [routePlans],
  );

  const onAssignRoute = async (value: string) => {
    if (!tripId) return;
    try {
      await assignRoute({ id: tripId, routePlanId: value === NO_ROUTE ? null : value }).unwrap();
      toast.success(value === NO_ROUTE ? 'Route unassigned' : 'Route assigned');
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to assign route');
    }
  };

  return {
    tripId,
    trip,
    crew,
    events,
    statuses,
    telemetry,
    live,
    routeOptions,
    assigningRoute,
    onAssignRoute,
    inProgress: trip.data?.status === 1,
  };
}

export type FleetTripDetailState = ReturnType<typeof useFleetTripDetail>;
