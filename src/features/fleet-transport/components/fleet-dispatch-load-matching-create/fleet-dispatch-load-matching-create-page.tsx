import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import {
  useAssignFleetTripLoadMatchMutation,
  useListFleetTripsQuery,
} from '../../api/fleet-transport.api';
import { FleetFormShell } from '../fleet-shared';

export function FleetDispatchLoadMatchingCreatePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tripId, setTripId] = useState(searchParams.get('tripId') ?? '');
  const [parcelId, setParcelId] = useState(searchParams.get('parcelId') ?? '');
  const [note, setNote] = useState('');
  const { data: trips } = useListFleetTripsQuery({ pageSize: 100 });
  const [assignLoad, { isLoading }] = useAssignFleetTripLoadMatchMutation();

  const onSubmit = async () => {
    if (!tripId || !parcelId.trim()) {
      toast.error('Select trip and enter parcel ID');
      return;
    }
    try {
      await assignLoad({
        id: tripId,
        parcelId: parcelId.trim(),
        note: note.trim() || null,
      }).unwrap();
      toast.success('Load matched to trip');
      navigate('/fleet-transport/dispatch/load-matching');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to assign load');
    }
  };

  return (
    <FleetFormShell
      title="Assign Trip Load"
      back={{ to: '/fleet-transport/dispatch/load-matching', label: 'Back to load matches' }}
      submitLabel="Assign load"
      saving={isLoading}
      onSubmit={onSubmit}
      columns={1}
    >
      <Select value={tripId} onValueChange={setTripId}>
        <SelectTrigger>
          <SelectValue placeholder="Select trip" />
        </SelectTrigger>
        <SelectContent>
          {trips?.data.map((trip) => (
            <SelectItem key={trip.id} value={trip.id}>
              {trip.tripNo} - {trip.vehiclePlateNumber ?? trip.vehicleId}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        value={parcelId}
        onChange={(event) => setParcelId(event.target.value)}
        placeholder="Parcel ID"
      />
      <Input
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Note (optional)"
      />
    </FleetFormShell>
  );
}
