import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useListBranchOptionsQuery } from '@/features/branches';
import {
  useCreateFleetTripCheckInMutation,
  useCreateFleetTripCheckOutMutation,
  useListFleetTripEventsQuery,
  useListFleetTripsQuery,
} from '../api/fleet-transport.api';

export type FleetCheckEventMode = 'in' | 'out';

const ALL_BRANCHES = '__all__';
const COPY = {
  in: { verb: 'check-in', title: 'Check-in', eventType: 0 },
  out: { verb: 'check-out', title: 'Check-out', eventType: 1 },
} as const;

/** Dispatch check-in/out for an in-progress trip: pickers, validation and recent events. */
export function useFleetDispatchCheckEvent(mode: FleetCheckEventMode) {
  const { verb, title, eventType } = COPY[mode];
  const [branchId, setBranchId] = useState(ALL_BRANCHES);
  const [tripId, setTripId] = useState('');
  const [occurredAt, setOccurredAt] = useState('');
  const [odometerKm, setOdometerKm] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [note, setNote] = useState('');

  const { data: branches = [] } = useListBranchOptionsQuery();
  const { data: trips } = useListFleetTripsQuery({ pageSize: 200, filters: { status: 1 } });
  const eventsQuery = useListFleetTripEventsQuery({ id: tripId }, { skip: !tripId });
  const [checkIn, inState] = useCreateFleetTripCheckInMutation();
  const [checkOut, outState] = useCreateFleetTripCheckOutMutation();
  const saving = mode === 'in' ? inState.isLoading : outState.isLoading;

  const selectedBranchId = branchId === ALL_BRANCHES ? null : branchId;
  const visibleTrips = useMemo(() => {
    const rows = trips?.data ?? [];
    if (!selectedBranchId) return rows;
    return rows.filter((trip) => trip.branchId === selectedBranchId);
  }, [trips?.data, selectedBranchId]);

  const selectedTrip = useMemo(
    () => visibleTrips.find((trip) => trip.id === tripId) ?? null,
    [visibleTrips, tripId],
  );

  const events = useMemo(
    () => (eventsQuery.data ?? []).filter((event) => event.eventType === eventType),
    [eventsQuery.data, eventType],
  );

  const onSubmit = useCallback(async () => {
    if (!tripId) {
      toast.error('Select a trip');
      return;
    }
    if (!odometerKm.trim()) {
      toast.error('Odometer is required');
      return;
    }
    if (!locationLabel.trim()) {
      toast.error('Location label is required');
      return;
    }
    const body = {
      id: tripId,
      occurredAt: occurredAt.trim() ? new Date(occurredAt).toISOString() : null,
      odometerKm: Number(odometerKm),
      locationLabel: locationLabel.trim(),
      note: note.trim() || null,
    };
    try {
      await (mode === 'in' ? checkIn(body) : checkOut(body)).unwrap();
      toast.success(`${title} recorded`);
      setOccurredAt('');
      setOdometerKm('');
      setLocationLabel('');
      setNote('');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || `Failed to record ${verb}`);
    }
  }, [mode, verb, title, tripId, odometerKm, locationLabel, occurredAt, note, checkIn, checkOut]);

  return {
    verb,
    allBranches: ALL_BRANCHES,
    branches,
    branchId,
    setBranchId,
    tripId,
    setTripId,
    visibleTrips,
    selectedTrip,
    occurredAt,
    setOccurredAt,
    odometerKm,
    setOdometerKm,
    locationLabel,
    setLocationLabel,
    note,
    setNote,
    saving,
    onSubmit,
    events,
    eventsLoading: eventsQuery.isFetching,
    eventsError: eventsQuery.error ? `Recent ${verb} events could not be loaded.` : null,
    refetchEvents: eventsQuery.refetch,
  };
}
