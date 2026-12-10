import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/auth-store';
import {
  useGetStockAllocationPolicyQuery,
  useUpsertStockAllocationPolicyMutation,
} from '@/features/inventory/api';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage, submitWith } from '../../../shared';

export function StockAllocationPolicyEditPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const { data } = useGetStockAllocationPolicyQuery(
    { companyId: user?.company?.id ?? '' },
    { skip: !user?.company?.id },
  );

  const [strategy, setStrategy] = useState('0');
  const [allowPartial, setAllowPartial] = useState('1');
  const [prioritizeSameBranch, setPrioritizeSameBranch] = useState('1');
  const [maxSourceLocations, setMaxSourceLocations] = useState('3');
  const [active, setActive] = useState('1');

  const [savePolicy, { isLoading }] = useUpsertStockAllocationPolicyMutation();

  useEffect(() => {
    if (!data) return;
    setStrategy(String(data.strategy));
    setAllowPartial(data.allowPartial ? '1' : '0');
    setPrioritizeSameBranch(data.prioritizeSameBranch ? '1' : '0');
    setMaxSourceLocations(String(data.maxSourceLocations));
    setActive(data.active ? '1' : '0');
  }, [data]);

  const onSubmit = async () => {
    try {
      await savePolicy({
        strategy: Number(strategy),
        allowPartial: allowPartial === '1',
        prioritizeSameBranch: prioritizeSameBranch === '1',
        maxSourceLocations: Number(maxSourceLocations),
        active: active === '1',
      }).unwrap();
      toast.success('Allocation policy saved');
      navigate('/inventory/stock-allocation-policy');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to save policy');
    }
  };

  return (
    <InventoryFormPage
      title="Edit Stock Allocation Policy"
      back={{ to: '/inventory/stock-allocation-policy', label: 'Back to allocation policy' }}
      onSubmit={submitWith(onSubmit)}
      submitLabel="Save policy"
      isSubmitting={isLoading}
    >
      <FormSection title="Policy" columns={2}>
        <Select value={strategy} onValueChange={setStrategy}>
          <SelectTrigger>
            <SelectValue placeholder="Strategy" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">FEFO</SelectItem>
            <SelectItem value="1">Oldest Receipt</SelectItem>
            <SelectItem value="2">Highest Available</SelectItem>
          </SelectContent>
        </Select>

        <Select value={allowPartial} onValueChange={setAllowPartial}>
          <SelectTrigger>
            <SelectValue placeholder="Allow Partial" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">Allow Partial</SelectItem>
            <SelectItem value="0">Disallow Partial</SelectItem>
          </SelectContent>
        </Select>

        <Select value={prioritizeSameBranch} onValueChange={setPrioritizeSameBranch}>
          <SelectTrigger>
            <SelectValue placeholder="Prioritize Same Branch" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">Prioritize Same Branch</SelectItem>
            <SelectItem value="0">Do Not Prioritize Same Branch</SelectItem>
          </SelectContent>
        </Select>

        <Input
          type="number"
          min={1}
          max={10}
          value={maxSourceLocations}
          onChange={(event) => setMaxSourceLocations(event.target.value)}
          placeholder="Max source locations"
        />

        <Select value={active} onValueChange={setActive}>
          <SelectTrigger>
            <SelectValue placeholder="Active" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">Active</SelectItem>
            <SelectItem value="0">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </FormSection>
    </InventoryFormPage>
  );
}
