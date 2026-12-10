import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useCloseFleetTripMutation,
  useGetFleetTripQuery,
  useStartFleetTripMutation,
} from '../api/fleet-transport.api';

export type TripOdometerStep = 'start' | 'close';

const LIST = '/fleet-transport/trips';
const STEP = {
  start: { word: 'Start', done: 'Trip started', status: 0 },
  close: { word: 'End', done: 'Trip closed', status: 1 },
} as const;

/** Start or close a trip with an odometer reading; same validation and messages as before. */
export function useFleetTripOdometer(step: TripOdometerStep) {
  const navigate = useNavigate();
  const { id: tripId = '' } = useParams<{ id: string }>();
  const [odometer, setOdometer] = useState('');
  const [note, setNote] = useState('');
  const trip = useGetFleetTripQuery(tripId, { skip: !tripId });
  const [startTrip, startState] = useStartFleetTripMutation();
  const [closeTrip, closeState] = useCloseFleetTripMutation();
  const config = STEP[step];
  const saving = step === 'start' ? startState.isLoading : closeState.isLoading;
  const allowed = trip.data?.status === config.status;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!tripId) return;
    const parsed = odometer.trim() ? Number(odometer) : null;
    if (parsed === null) {
      toast.error(`${config.word} odometer is required`);
      return;
    }
    if (!Number.isFinite(parsed) || parsed < 0 || !Number.isInteger(parsed)) {
      toast.error(`${config.word} odometer must be a non-negative integer`);
      return;
    }
    const noteValue = note.trim() || null;
    try {
      if (step === 'start') {
        await startTrip({ id: tripId, startOdometerKm: parsed, note: noteValue }).unwrap();
      } else {
        await closeTrip({ id: tripId, endOdometerKm: parsed, note: noteValue }).unwrap();
      }
      toast.success(config.done);
      navigate(LIST);
    } catch (error) {
      toast.error(getErrorMessage(error, '') || `Failed to ${step} trip`);
    }
  };

  return {
    tripId,
    trip,
    odometer,
    setOdometer,
    note,
    setNote,
    saving,
    allowed,
    submit,
    cancel: () => navigate(LIST),
    word: config.word,
  };
}
