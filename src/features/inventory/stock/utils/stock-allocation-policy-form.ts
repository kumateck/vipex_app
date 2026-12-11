import { z } from 'zod';
import type { FormFieldConfig } from '@/shared/forms';
import type { StockAllocationPolicy } from '../types/inventory-stock.types';

/** Max source locations had `min=1 max=10` on its input; the rest are selects. */
export const stockAllocationPolicyFormSchema = z.object({
  strategy: z.string(),
  allowPartial: z.string(),
  prioritizeSameBranch: z.string(),
  maxSourceLocations: z
    .number()
    .int('Must be a whole number')
    .min(1, 'Must be at least 1')
    .max(10, 'Must be at most 10')
    .nullable(),
  active: z.string(),
});

export type StockAllocationPolicyFormValues = z.infer<typeof stockAllocationPolicyFormSchema>;

export const DEFAULT_STOCK_ALLOCATION_POLICY: StockAllocationPolicyFormValues = {
  strategy: '0',
  allowPartial: '1',
  prioritizeSameBranch: '1',
  maxSourceLocations: 3,
  active: '1',
};

export const STOCK_ALLOCATION_POLICY_FIELDS: FormFieldConfig<StockAllocationPolicyFormValues>[] = [
  {
    type: 'select',
    name: 'strategy',
    label: 'Strategy',
    options: [
      { value: '0', label: 'FEFO' },
      { value: '1', label: 'Oldest Receipt' },
      { value: '2', label: 'Highest Available' },
    ],
  },
  {
    type: 'select',
    name: 'allowPartial',
    label: 'Allow Partial',
    options: [
      { value: '1', label: 'Allow Partial' },
      { value: '0', label: 'Disallow Partial' },
    ],
  },
  {
    type: 'select',
    name: 'prioritizeSameBranch',
    label: 'Prioritize Same Branch',
    options: [
      { value: '1', label: 'Prioritize Same Branch' },
      { value: '0', label: 'Do Not Prioritize Same Branch' },
    ],
  },
  {
    type: 'number',
    name: 'maxSourceLocations',
    label: 'Max source locations',
    placeholder: 'Max source locations',
    min: 1,
    max: 10,
  },
  {
    type: 'select',
    name: 'active',
    label: 'Active',
    options: [
      { value: '1', label: 'Active' },
      { value: '0', label: 'Inactive' },
    ],
  },
];

export const STOCK_ALLOCATION_POLICY_FIELD_NAMES = STOCK_ALLOCATION_POLICY_FIELDS.map(
  (field) => field.name,
);

export function stockAllocationPolicyToFormValues(
  policy: StockAllocationPolicy,
): StockAllocationPolicyFormValues {
  return {
    strategy: String(policy.strategy),
    allowPartial: policy.allowPartial ? '1' : '0',
    prioritizeSameBranch: policy.prioritizeSameBranch ? '1' : '0',
    maxSourceLocations: policy.maxSourceLocations,
    active: policy.active ? '1' : '0',
  };
}

/** Same body as before. */
export function toStockAllocationPolicyInput(values: StockAllocationPolicyFormValues) {
  return {
    strategy: Number(values.strategy),
    allowPartial: values.allowPartial === '1',
    prioritizeSameBranch: values.prioritizeSameBranch === '1',
    maxSourceLocations: Number(values.maxSourceLocations),
    active: values.active === '1',
  };
}
