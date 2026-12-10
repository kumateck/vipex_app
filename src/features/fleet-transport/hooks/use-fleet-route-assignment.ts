import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useListBranchOptionsQuery } from '@/features/branches';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { ALL } from '@/shared/layout';
import {
  useAssignFleetTripRouteMutation,
  useGetFleetDispatchRouteAssignmentQueueQuery,
  useListFleetRoutePlansQuery,
} from '../api/fleet-transport.api';

export const UNASSIGN = '__none__';
export type RouteQueueTrip = NonNullable<
  ReturnType<typeof useGetFleetDispatchRouteAssignmentQueueQuery>['data']
>['data'][number];
const NONE: RouteQueueTrip[] = [];

/** Planned trips needing a route, and route plan assignment (same-branch plans first, as before). */
export function useFleetRouteAssignment() {
  const [branchId, setBranchId] = useState(ALL);
  const [tripId, setTripId] = useState('');
  const [routePlanId, setRoutePlanId] = useState(UNASSIGN);
  const selectedBranchId = branchId === ALL ? undefined : branchId;
  const { data: branches = [] } = useListBranchOptionsQuery();
  const queue = useGetFleetDispatchRouteAssignmentQueueQuery({
    branchId: selectedBranchId,
    limit: 300,
  });
  const { data: routePlans = [] } = useListFleetRoutePlansQuery();
  const [assignRoute, { isLoading: saving }] = useAssignFleetTripRouteMutation();
  const queueRows = queue.data?.data ?? NONE;

  const trips = useMemo(
    () =>
      selectedBranchId ? queueRows.filter((trip) => trip.branchId === selectedBranchId) : queueRows,
    [queueRows, selectedBranchId],
  );
  const selectedTrip = trips.find((trip) => trip.id === tripId) ?? null;
  const tripBranch = selectedTrip?.branchId;

  const routeOptions = useMemo(() => {
    const sameBranch = tripBranch ? routePlans.filter((r) => r.branchId === tripBranch) : [];
    const list = sameBranch.length ? sameBranch : routePlans;
    return [
      { value: UNASSIGN, label: 'Unassign route' },
      ...list.map((route) => ({ value: route.id, label: route.name })),
    ];
  }, [routePlans, tripBranch]);

  const tripOptions = useMemo(
    () =>
      trips.map((trip) => ({
        value: trip.id,
        label: `${trip.tripNo} - ${trip.vehiclePlateNumber ?? trip.vehicleId}`,
      })),
    [trips],
  );
  const branchOptions = useMemo(
    () => branches.map((branch) => ({ value: branch.id, label: branch.name })),
    [branches],
  );

  const pickTrip = (id: string) => {
    setTripId(id);
    setRoutePlanId(trips.find((item) => item.id === id)?.routePlanId ?? UNASSIGN);
  };

  const assign = async () => {
    if (!tripId) {
      toast.error('Select a trip');
      return;
    }
    try {
      await assignRoute({
        id: tripId,
        routePlanId: routePlanId === UNASSIGN ? null : routePlanId,
      }).unwrap();
      toast.success('Route assignment updated');
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to update route assignment');
    }
  };

  return {
    branchId,
    setBranchId,
    branchOptions,
    queue,
    trips,
    tripId,
    tripOptions,
    pickTrip,
    selectedTrip,
    routePlanId,
    setRoutePlanId,
    routeOptions,
    assign,
    saving,
    missing: trips.filter((trip) => !trip.routePlanId).length,
    conflicts: trips.filter((trip) => trip.hasConflict).length,
  };
}
