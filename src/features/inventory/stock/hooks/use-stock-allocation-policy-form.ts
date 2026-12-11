import { useMemo } from 'react';
import {
  useGetStockAllocationPolicyQuery,
  useUpsertStockAllocationPolicyMutation,
} from '@/features/inventory/api';
import { useEntityForm } from '@/shared/forms';
import { useAuthStore } from '@/stores/auth-store';
import { useInventoryFormSubmit } from '../../shared';
import {
  DEFAULT_STOCK_ALLOCATION_POLICY,
  STOCK_ALLOCATION_POLICY_FIELD_NAMES,
  stockAllocationPolicyFormSchema,
  stockAllocationPolicyToFormValues,
  toStockAllocationPolicyInput,
  type StockAllocationPolicyFormValues,
} from '../utils/stock-allocation-policy-form';

export const STOCK_ALLOCATION_POLICY_PATH = '/inventory/stock-allocation-policy';

/** Edit the company's stock allocation policy (prefilled from the saved one). */
export function useStockAllocationPolicyForm() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? '');
  const { data } = useGetStockAllocationPolicyQuery({ companyId }, { skip: !companyId });
  const values = useMemo(
    () => (data ? stockAllocationPolicyToFormValues(data) : undefined),
    [data],
  );
  const form = useEntityForm({
    schema: stockAllocationPolicyFormSchema,
    defaultValues: DEFAULT_STOCK_ALLOCATION_POLICY,
    values,
  });
  const [savePolicy] = useUpsertStockAllocationPolicyMutation();
  const submit = useInventoryFormSubmit(form, {
    fieldNames: STOCK_ALLOCATION_POLICY_FIELD_NAMES,
    save: (formValues: StockAllocationPolicyFormValues) =>
      savePolicy(toStockAllocationPolicyInput(formValues)).unwrap(),
    successMessage: 'Allocation policy saved',
    fallbackMessage: 'Failed to save policy',
    redirectTo: STOCK_ALLOCATION_POLICY_PATH,
    replace: false,
  });
  return { form, ...submit };
}
