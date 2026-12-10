import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  useCreateFleetDowntimeEventMutation,
  useListFleetVehicleOptionsQuery,
} from '../../api/fleet-transport.api';
import { FleetFormShell } from '../fleet-shared';

export function FleetMaintenanceDowntimeCreatePage() {
  const navigate = useNavigate();
  const { data: vehicleOptions = [] } = useListFleetVehicleOptionsQuery({ isActive: true });
  const [createDowntime, { isLoading: saving }] = useCreateFleetDowntimeEventMutation();

  const [vehicleId, setVehicleId] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');

  const onCreate = async () => {
    if (!vehicleId || !reason.trim()) {
      toast.error('Vehicle and downtime reason are required');
      return;
    }
    try {
      await createDowntime({
        vehicleId,
        reason: reason.trim(),
        note: note.trim() || null,
      }).unwrap();
      toast.success('Downtime event created');
      navigate('/fleet-transport/maintenance');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create downtime');
    }
  };

  return (
    <FleetFormShell
      title="Start downtime event"
      back={{ to: '/fleet-transport/maintenance', label: 'Maintenance' }}
      submitLabel="Start downtime"
      saving={saving}
      onSubmit={onCreate}
    >
      <Select value={vehicleId} onValueChange={setVehicleId}>
        <SelectTrigger>
          <SelectValue placeholder="Select vehicle" />
        </SelectTrigger>
        <SelectContent>
          {vehicleOptions.map((vehicle) => (
            <SelectItem key={vehicle.id} value={vehicle.id}>
              {vehicle.plateNumber} - {vehicle.model}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        placeholder="Downtime reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      <Input placeholder="Note" value={note} onChange={(event) => setNote(event.target.value)} />
    </FleetFormShell>
  );
}
