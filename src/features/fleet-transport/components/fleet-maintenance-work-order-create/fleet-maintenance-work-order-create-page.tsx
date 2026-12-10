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
  useCreateFleetMaintenanceWorkOrderMutation,
  useListFleetVehicleOptionsQuery,
} from '../../api/fleet-transport.api';
import { FleetFormShell } from '../fleet-shared';

export function FleetMaintenanceWorkOrderCreatePage() {
  const navigate = useNavigate();
  const { data: vehicleOptions = [] } = useListFleetVehicleOptionsQuery({ isActive: true });
  const [createWorkOrder, { isLoading: saving }] = useCreateFleetMaintenanceWorkOrderMutation();

  const [vehicleId, setVehicleId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');

  const onCreate = async () => {
    if (!vehicleId || !title.trim()) {
      toast.error('Vehicle and work order title are required');
      return;
    }
    try {
      await createWorkOrder({
        vehicleId,
        title: title.trim(),
        description: description.trim() || null,
        estimatedCostPsw: estimatedCost.trim() ? Number(estimatedCost) : 0,
      }).unwrap();
      toast.success('Work order created');
      navigate('/fleet-transport/maintenance');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create work order');
    }
  };

  return (
    <FleetFormShell
      title="Create Work Order"
      back={{ to: '/fleet-transport/maintenance', label: 'Back' }}
      submitLabel="Create work order"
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
        placeholder="Work order title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Input
        placeholder="Description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <Input
        type="number"
        min={0}
        placeholder="Estimated cost (psw)"
        value={estimatedCost}
        onChange={(event) => setEstimatedCost(event.target.value)}
      />
    </FleetFormShell>
  );
}
