import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useCreateFleetTripCheckInMutation,
  useCreateFleetTripCheckOutMutation,
  useRecordFleetTripStatusUpdateMutation,
  useRecordFleetTripTelemetryPointMutation,
} from '../api/fleet-transport.api';
import { toNumberOrNull } from '../utils/fleet-trip-records';

const EMPTY_EVENT = { odometerKm: '', locationLabel: '', latitude: '', longitude: '', note: '' };
const EMPTY_STATUS = { statusType: '0', locationLabel: '', note: '' };
const EMPTY_POINT = { latitude: '', longitude: '', speedKph: '', note: '' };

/** Check-in/out, status update and telemetry entry for an in-progress trip (same payloads). */
export function useFleetTripRecords(tripId: string) {
  const [event, setEvent] = useState(EMPTY_EVENT);
  const [status, setStatus] = useState(EMPTY_STATUS);
  const [point, setPoint] = useState(EMPTY_POINT);
  const [createCheckIn, checkIn] = useCreateFleetTripCheckInMutation();
  const [createCheckOut, checkOut] = useCreateFleetTripCheckOutMutation();
  const [recordStatus, statusState] = useRecordFleetTripStatusUpdateMutation();
  const [recordTelemetry, telemetryState] = useRecordFleetTripTelemetryPointMutation();

  const recordCheckEvent = async (kind: 'checkIn' | 'checkOut') => {
    if (!tripId) return;
    const payload = {
      id: tripId,
      odometerKm: toNumberOrNull(event.odometerKm),
      locationLabel: event.locationLabel.trim() || null,
      latitude: toNumberOrNull(event.latitude),
      longitude: toNumberOrNull(event.longitude),
      note: event.note.trim() || null,
    };
    try {
      if (kind === 'checkIn') await createCheckIn(payload).unwrap();
      else await createCheckOut(payload).unwrap();
      setEvent(EMPTY_EVENT);
      toast.success(kind === 'checkIn' ? 'Check-in recorded' : 'Check-out recorded');
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to record trip event');
    }
  };

  const recordTripStatus = async () => {
    if (!tripId) return;
    try {
      await recordStatus({
        id: tripId,
        statusType: Number(status.statusType),
        locationLabel: status.locationLabel.trim() || null,
        note: status.note.trim() || null,
      }).unwrap();
      setStatus((current) => ({ ...current, locationLabel: '', note: '' }));
      toast.success('Trip status update recorded');
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to record status update');
    }
  };

  const recordPoint = async () => {
    if (!tripId) return;
    const latitude = toNumberOrNull(point.latitude);
    const longitude = toNumberOrNull(point.longitude);
    if (latitude === null || longitude === null) {
      toast.error('Telemetry latitude and longitude are required');
      return;
    }
    try {
      await recordTelemetry({
        id: tripId,
        latitude,
        longitude,
        speedKph: toNumberOrNull(point.speedKph),
        source: point.note.trim() || null,
      }).unwrap();
      setPoint(EMPTY_POINT);
      toast.success('Telemetry point recorded');
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to record telemetry');
    }
  };

  return {
    event,
    setEvent,
    status,
    setStatus,
    point,
    setPoint,
    recordCheckEvent,
    recordTripStatus,
    recordPoint,
    savingEvent: checkIn.isLoading || checkOut.isLoading,
    savingStatus: statusState.isLoading,
    savingPoint: telemetryState.isLoading,
  };
}

export type FleetTripRecordsState = ReturnType<typeof useFleetTripRecords>;
