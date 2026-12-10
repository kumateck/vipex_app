import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { useCreateFleetMaintenancePartMutation } from '../../api/fleet-transport.api';
import { FleetFormShell } from '../fleet-shared';

export function FleetMaintenancePartCreatePage() {
  const navigate = useNavigate();
  const [createPart, { isLoading: saving }] = useCreateFleetMaintenancePartMutation();

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState('unit');
  const [qtyOnHand, setQtyOnHand] = useState('0');
  const [reorderLevel, setReorderLevel] = useState('0');
  const [averageUnitCost, setAverageUnitCost] = useState('0');
  const [note, setNote] = useState('');

  const onCreate = async () => {
    if (!sku.trim() || !name.trim()) {
      toast.error('Part SKU and name are required');
      return;
    }
    try {
      await createPart({
        sku: sku.trim(),
        name: name.trim(),
        category: category.trim() || null,
        unit: unit.trim() || 'unit',
        qtyOnHand: qtyOnHand.trim() ? Number(qtyOnHand) : 0,
        reorderLevel: reorderLevel.trim() ? Number(reorderLevel) : 0,
        averageUnitCostPsw: averageUnitCost.trim() ? Number(averageUnitCost) : 0,
        note: note.trim() || null,
      }).unwrap();
      toast.success('Maintenance part created');
      navigate('/fleet-transport/maintenance');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create maintenance part');
    }
  };

  return (
    <FleetFormShell
      title="Create Maintenance Part"
      back={{ to: '/fleet-transport/maintenance', label: 'Back' }}
      submitLabel="Create part"
      saving={saving}
      onSubmit={onCreate}
      columns={3}
    >
      <Input placeholder="Part SKU" value={sku} onChange={(event) => setSku(event.target.value)} />
      <Input
        placeholder="Part name"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Input
        placeholder="Category"
        value={category}
        onChange={(event) => setCategory(event.target.value)}
      />
      <Input placeholder="Unit" value={unit} onChange={(event) => setUnit(event.target.value)} />
      <Input
        type="number"
        min={0}
        placeholder="Qty on hand"
        value={qtyOnHand}
        onChange={(event) => setQtyOnHand(event.target.value)}
      />
      <Input
        type="number"
        min={0}
        placeholder="Reorder level"
        value={reorderLevel}
        onChange={(event) => setReorderLevel(event.target.value)}
      />
      <Input
        type="number"
        min={0}
        placeholder="Avg unit cost (psw)"
        value={averageUnitCost}
        onChange={(event) => setAverageUnitCost(event.target.value)}
      />
      <Input placeholder="Note" value={note} onChange={(event) => setNote(event.target.value)} />
    </FleetFormShell>
  );
}
