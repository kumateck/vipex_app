import { z } from 'zod';
import type { FormFieldConfig } from '@/shared/forms';

const required = z.string().min(1, 'Required');

export const inventoryApprovalPolicyFormSchema = z.object({
  entityType: required,
  minAmount: required,
  maxAmount: z.string(),
  slaHours: required,
});

export type InventoryApprovalPolicyFormValues = z.infer<typeof inventoryApprovalPolicyFormSchema>;

export const DEFAULT_INVENTORY_APPROVAL_POLICY: InventoryApprovalPolicyFormValues = {
  entityType: '1',
  minAmount: '0',
  maxAmount: '',
  slaHours: '24',
};

export const INVENTORY_APPROVAL_POLICY_FIELDS: FormFieldConfig<InventoryApprovalPolicyFormValues>[] =
  [
    { type: 'text', name: 'entityType', label: 'Entity Type', required: true },
    { type: 'text', name: 'minAmount', label: 'Minimum Amount', required: true },
    { type: 'text', name: 'maxAmount', label: 'Maximum Amount (optional)' },
    { type: 'text', name: 'slaHours', label: 'SLA Hours', required: true },
  ];

export const INVENTORY_APPROVAL_POLICY_FIELD_NAMES = Object.keys(DEFAULT_INVENTORY_APPROVAL_POLICY);

/** Same body as before: numbers, blank maximum as `null`, always active. */
export function toInventoryApprovalPolicyInput(values: InventoryApprovalPolicyFormValues) {
  return {
    entityType: Number(values.entityType),
    minAmount: Number(values.minAmount),
    maxAmount: values.maxAmount ? Number(values.maxAmount) : null,
    slaHours: Number(values.slaHours),
    active: true,
  };
}
