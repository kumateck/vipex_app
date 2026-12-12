import { z } from 'zod';
import type { FormFieldConfig } from '@/shared/forms';
import { STOCK_MAINTENANCE_ISSUE_TYPE_OPTIONS } from '../constants/stock-options';
import {
  createStockMaintenanceSchema,
  resolveStockMaintenanceSchema,
  type CreateStockMaintenanceFormValues,
  type ResolveStockMaintenanceFormValues,
} from '../schemas/stock-forms.schema';
import { stockItemFields, type StockItemFieldOptions } from './stock-item-fields';
import { toSelectOptions } from './stock-form-units';

/** Same rules as `createStockMaintenanceSchema`; the issue type select holds a string. */
export const stockMaintenanceFormSchema = createStockMaintenanceSchema.extend({
  issueType: z.string(),
});

export type StockMaintenanceFormValues = z.infer<typeof stockMaintenanceFormSchema>;

export const EMPTY_STOCK_MAINTENANCE: StockMaintenanceFormValues = {
  productId: '',
  locationId: '',
  issueType: '0',
  quantity: '',
  notes: '',
};

export function stockMaintenanceFields(
  lookups: StockItemFieldOptions,
): FormFieldConfig<StockMaintenanceFormValues>[] {
  return [
    ...stockItemFields<StockMaintenanceFormValues>(lookups),
    {
      type: 'select',
      name: 'issueType',
      label: 'Issue type',
      placeholder: 'Select issue type',
      options: toSelectOptions(STOCK_MAINTENANCE_ISSUE_TYPE_OPTIONS),
      searchable: true,
    },
    { type: 'text', name: 'quantity', label: 'Quantity (base units)', required: true },
    { type: 'textarea', name: 'notes', label: 'Notes (optional)', span: 'full' },
  ];
}

export const STOCK_MAINTENANCE_FIELD_NAMES = Object.keys(EMPTY_STOCK_MAINTENANCE);

/** Same body as before, with the issue type as a number. */
export function toStockMaintenanceInput(
  values: StockMaintenanceFormValues,
): CreateStockMaintenanceFormValues {
  return { ...values, issueType: Number(values.issueType) };
}

export { resolveStockMaintenanceSchema };

export const EMPTY_MAINTENANCE_RESOLUTION: ResolveStockMaintenanceFormValues = {
  quantityReturned: '',
  quantityDisposed: '',
  notes: '',
};

export const MAINTENANCE_RESOLUTION_FIELDS: FormFieldConfig<ResolveStockMaintenanceFormValues>[] = [
  { type: 'text', name: 'quantityReturned', label: 'Quantity returned' },
  { type: 'text', name: 'quantityDisposed', label: 'Quantity disposed' },
  { type: 'textarea', name: 'notes', label: 'Notes', span: 'full' },
];

export const MAINTENANCE_RESOLUTION_FIELD_NAMES = Object.keys(EMPTY_MAINTENANCE_RESOLUTION);
