import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useMemo, useState } from 'react';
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
  useAdjustFleetMaintenancePartStockMutation,
  useListFleetMaintenancePartsQuery,
} from '../../api/fleet-transport.api';
import { FleetFormShell } from '../fleet-shared';

export function FleetMaintenanceStockMovementCreatePage() {
  const { data: partsRes, refetch: refetchParts } = useListFleetMaintenancePartsQuery({
    pageSize: 100,
  });
  const parts = useMemo(() => partsRes?.data ?? [], [partsRes?.data]);
  const [adjustPartStock, { isLoading: saving }] = useAdjustFleetMaintenancePartStockMutation();

  const [partId, setPartId] = useState('');
  const [movementType, setMovementType] = useState('0');
  const [quantity, setQuantity] = useState('1');
  const [unitCost, setUnitCost] = useState('');
  const [note, setNote] = useState('');

  const onCreate = async () => {
    if (!partId) {
      toast.error('Select a part');
      return;
    }
    try {
      await adjustPartStock({
        partId,
        movementType: Number(movementType),
        quantity: quantity.trim() ? Number(quantity) : 1,
        unitCostPsw: unitCost.trim() ? Number(unitCost) : undefined,
        note: note.trim() || null,
      }).unwrap();
      toast.success('Part stock updated');
      setQuantity('1');
      setUnitCost('');
      setNote('');
      await refetchParts();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to update part stock');
    }
  };

  return (
    <FleetFormShell
      title="Post Stock Movement"
      back={{ to: '/fleet-transport/maintenance/parts/movements', label: 'Movement history' }}
      submitLabel="Post movement"
      saving={saving}
      onSubmit={onCreate}
      columns={3}
    >
      <Select value={partId} onValueChange={setPartId}>
        <SelectTrigger>
          <SelectValue placeholder="Select part" />
        </SelectTrigger>
        <SelectContent>
          {parts.map((part) => (
            <SelectItem key={part.id} value={part.id}>
              {part.sku} - {part.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={movementType} onValueChange={setMovementType}>
        <SelectTrigger>
          <SelectValue placeholder="Movement type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="0">Stock In</SelectItem>
          <SelectItem value="1">Stock Out</SelectItem>
          <SelectItem value="2">Adjustment</SelectItem>
        </SelectContent>
      </Select>
      <Input
        type="number"
        min={1}
        placeholder="Quantity"
        value={quantity}
        onChange={(event) => setQuantity(event.target.value)}
      />
      <Input
        type="number"
        min={0}
        placeholder="Unit cost (optional)"
        value={unitCost}
        onChange={(event) => setUnitCost(event.target.value)}
      />
      <Input
        placeholder="Movement note"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
    </FleetFormShell>
  );
}
