import { z } from 'zod';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';
import type { ProcurementFleetPolicy } from '../api/procurement.api';

/** Select value for "no preferred supplier"; sent to the API as `null`. */
export const NO_SUPPLIER = '__none__';

export const DEMAND_URGENCY_OPTIONS: readonly SelectOption[] = [
  { value: '0', label: 'Low' },
  { value: '1', label: 'Normal' },
  { value: '2', label: 'High' },
  { value: '3', label: 'Critical' },
];

export const fleetPolicyFormSchema = z.object({
  branchId: z.string(),
  preferredSupplierId: z.string(),
  demandUrgency: z.string(),
  // Same bounds the API enforces (`t.Number({ minimum: 1, maximum: 5 })`).
  replenishMultiplier: z
    .number({ error: 'Enter a multiplier from 1 to 5' })
    .min(1, 'Multiplier must be at least 1')
    .max(5, 'Multiplier must be at most 5')
    .nullable()
    .refine((value) => value !== null, 'Enter a multiplier from 1 to 5'),
  isActive: z.boolean(),
  note: z.string(),
});

/** Values while editing (multiplier may be empty) and after validation. */
export type FleetPolicyFormValues = z.input<typeof fleetPolicyFormSchema>;
type FleetPolicyOutput = z.output<typeof fleetPolicyFormSchema>;

export const EMPTY_FLEET_POLICY: FleetPolicyFormValues = {
  branchId: '',
  preferredSupplierId: NO_SUPPLIER,
  demandUrgency: '1',
  replenishMultiplier: 1,
  isActive: true,
  note: '',
};

/** Branch scope is chosen on create only; status is changed on edit only (as before). */
export function fleetPolicyFields(
  mode: 'create' | 'edit',
  suppliers: readonly { id: string; name: string }[],
  suppliersLoading: boolean,
): FormFieldConfig<FleetPolicyFormValues>[] {
  const supplierOptions: SelectOption[] = [
    { value: NO_SUPPLIER, label: 'No preferred supplier' },
    ...suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name })),
  ];
  const fields: (FormFieldConfig<FleetPolicyFormValues> | null)[] = [
    mode === 'create'
      ? {
          type: 'text',
          name: 'branchId',
          label: 'Branch ID',
          placeholder: 'Leave blank for a global rule',
          description: 'Blank applies the rule to every branch.',
        }
      : null,
    {
      type: 'select',
      name: 'preferredSupplierId',
      searchable: true,
      label: 'Preferred supplier',
      options: supplierOptions,
      loading: suppliersLoading,
    },
    {
      type: 'select',
      name: 'demandUrgency',
      label: 'Demand urgency',
      options: DEMAND_URGENCY_OPTIONS,
      required: true,
    },
    {
      type: 'number',
      name: 'replenishMultiplier',
      label: 'Replenish multiplier',
      min: 1,
      max: 5,
      required: true,
      description: 'From 1 to 5.',
    },
    mode === 'edit' ? { type: 'checkbox', name: 'isActive', label: 'Active rule' } : null,
    { type: 'text', name: 'note', label: 'Note', span: 'full' },
  ];
  return fields.filter((field) => field !== null);
}

/** Request bodies identical to the pre-builder pages. */
export function toCreateFleetPolicyPayload(values: FleetPolicyOutput) {
  return {
    branchId: values.branchId.trim() ? values.branchId.trim() : null,
    ...sharedPayload(values),
    isActive: true,
  };
}

export function toUpdateFleetPolicyPayload(values: FleetPolicyOutput) {
  return { ...sharedPayload(values), isActive: values.isActive };
}

function sharedPayload(values: FleetPolicyOutput) {
  return {
    preferredSupplierId:
      values.preferredSupplierId === NO_SUPPLIER ? null : values.preferredSupplierId,
    demandUrgency: Number(values.demandUrgency),
    replenishMultiplier: values.replenishMultiplier,
    note: values.note.trim() || null,
  };
}

export function fleetPolicyToFormValues(policy: ProcurementFleetPolicy): FleetPolicyFormValues {
  return {
    branchId: policy.branchId ?? '',
    preferredSupplierId: policy.preferredSupplierId ?? NO_SUPPLIER,
    demandUrgency: String(policy.demandUrgency),
    replenishMultiplier: policy.replenishMultiplier,
    isActive: policy.isActive,
    note: policy.note ?? '',
  };
}
