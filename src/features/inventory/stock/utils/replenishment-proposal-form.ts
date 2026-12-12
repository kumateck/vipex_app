import { z } from 'zod';
import type { FormFieldConfig } from '@/shared/forms';

export const replenishmentProposalFormSchema = z.object({
  scopeLocationId: z.string(),
  leadTimeDays: z.string().min(1, 'Required'),
  coverageDays: z.string().min(1, 'Required'),
  notes: z.string(),
});

export type ReplenishmentProposalFormValues = z.infer<typeof replenishmentProposalFormSchema>;

export const DEFAULT_REPLENISHMENT_PROPOSAL: ReplenishmentProposalFormValues = {
  scopeLocationId: '',
  leadTimeDays: '7',
  coverageDays: '14',
  notes: '',
};

export const REPLENISHMENT_PROPOSAL_FIELDS: FormFieldConfig<ReplenishmentProposalFormValues>[] = [
  { type: 'text', name: 'scopeLocationId', label: 'Scope Location (optional)' },
  { type: 'text', name: 'leadTimeDays', label: 'Lead Time Days', required: true },
  { type: 'text', name: 'coverageDays', label: 'Coverage Days', required: true },
  { type: 'textarea', name: 'notes', label: 'Notes' },
];

export const REPLENISHMENT_PROPOSAL_FIELD_NAMES = Object.keys(DEFAULT_REPLENISHMENT_PROPOSAL);

/** Same body as before: blank scope as `null`, day counts as numbers. */
export function toReplenishmentProposalInput(values: ReplenishmentProposalFormValues) {
  return {
    scopeLocationId: values.scopeLocationId || null,
    leadTimeDays: Number(values.leadTimeDays),
    coverageDays: Number(values.coverageDays),
    notes: values.notes || undefined,
  };
}
