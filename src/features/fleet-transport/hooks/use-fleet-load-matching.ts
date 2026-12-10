import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { ALL } from '@/shared/layout';
import {
  useGetFleetDispatchLoadCandidatesQuery,
  useListFleetTripLoadMatchesQuery,
  useListFleetTripsQuery,
  useUpdateFleetTripLoadMatchStatusMutation,
  type FleetTripLoadMatch,
} from '../api/fleet-transport.api';

const NONE: FleetTripLoadMatch[] = [];

/** Load matching for one trip: candidates, load rows by status and status updates. */
export function useFleetLoadMatching() {
  const [tripId, setTripId] = useState('');
  const [status, setStatus] = useState(ALL);
  const [search, setSearch] = useState('');
  const trips = useListFleetTripsQuery({ pageSize: 200 });
  const matchesQuery = useListFleetTripLoadMatchesQuery({ id: tripId }, { skip: !tripId });
  const candidates = useGetFleetDispatchLoadCandidatesQuery(
    { tripId, search: search.trim() || undefined, limit: 100 },
    { skip: !tripId },
  );
  const [updateStatus, { isLoading: updating }] = useUpdateFleetTripLoadMatchStatusMutation();
  const matches = matchesQuery.data ?? NONE;

  const summary = useMemo(() => {
    const count = (value: number) => matches.filter((row) => row.status === value).length;
    return { assigned: count(0), loaded: count(1), unloaded: count(2), cancelled: count(3) };
  }, [matches]);
  const visibleMatches = useMemo(
    () => (status === ALL ? matches : matches.filter((row) => String(row.status) === status)),
    [matches, status],
  );
  const tripOptions = useMemo(
    () =>
      (trips.data?.data ?? []).map((trip) => ({
        value: trip.id,
        label: `${trip.tripNo} - ${trip.vehiclePlateNumber ?? trip.vehicleId}`,
      })),
    [trips.data],
  );

  const mark = async (loadMatchId: string, next: number) => {
    try {
      await updateStatus({ loadMatchId, status: next }).unwrap();
      toast.success('Load status updated');
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to update load status');
    }
  };

  return {
    tripId,
    setTripId,
    tripOptions,
    status,
    setStatus,
    search,
    setSearch,
    summary,
    matchesQuery,
    visibleMatches,
    candidates,
    mark,
    updating,
  };
}

export type FleetLoadMatchingState = ReturnType<typeof useFleetLoadMatching>;
