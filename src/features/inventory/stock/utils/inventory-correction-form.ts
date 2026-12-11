import { z } from 'zod';
import type { FormFieldConfig } from '@/shared/forms';

const required = z.string().min(1, 'Required');

export const inventoryCorrectionFormSchema = z.object({
  productId: required,
  locationId: required,
  quantityChange: required,
  notes: z.string(),
});

export type InventoryCorrectionFormValues = z.infer<typeof inventoryCorrectionFormSchema>;

export const EMPTY_INVENTORY_CORRECTION: InventoryCorrectionFormValues = {
  productId: '',
  locationId: '',
  quantityChange: '',
  notes: '',
};

export const INVENTORY_CORRECTION_FIELDS: FormFieldConfig<InventoryCorrectionFormValues>[] = [
  { type: 'text', name: 'productId', label: 'Product ID', required: true },
  { type: 'text', name: 'locationId', label: 'Location ID', required: true },
  { type: 'text', name: 'quantityChange', label: 'Quantity Change (+/-)', required: true },
  { type: 'textarea', name: 'notes', label: 'Notes' },
];

export const INVENTORY_CORRECTION_FIELD_NAMES = Object.keys(EMPTY_INVENTORY_CORRECTION);

/** Same body as before; blank notes are left out. */
export function toInventoryCorrectionInput(values: InventoryCorrectionFormValues) {
  return {
    productId: values.productId,
    locationId: values.locationId,
    quantityChange: values.quantityChange,
    notes: values.notes || undefined,
  };
}
