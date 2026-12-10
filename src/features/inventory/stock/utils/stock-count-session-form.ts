import { z } from 'zod';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';
import type { StockCountSessionCreateInput } from '../types/inventory-stock.types';

/** "Location is required" was a toast before; it now shows under the field. */
export const stockCountSessionFormSchema = z.object({
  locationId: z.string().refine((value) => value.trim().length > 0, 'Location is required'),
  productIds: z.array(z.string()),
  notes: z.string(),
});

export type StockCountSessionFormValues = z.infer<typeof stockCountSessionFormSchema>;

export const EMPTY_STOCK_COUNT_SESSION: StockCountSessionFormValues = {
  locationId: '',
  productIds: [],
  notes: '',
};

export const STOCK_COUNT_SESSION_FIELD_NAMES = Object.keys(EMPTY_STOCK_COUNT_SESSION);

export function stockCountSessionFields(
  locationOptions: SelectOption[],
  locationsLoading: boolean,
  productScopeField: FormFieldConfig<StockCountSessionFormValues>,
): FormFieldConfig<StockCountSessionFormValues>[] {
  return [
    {
      type: 'select',
      name: 'locationId',
      label: 'Location',
      placeholder: 'Select location',
      options: locationOptions,
      loading: locationsLoading,
      searchable: true,
      required: true,
    },
    productScopeField,
    { type: 'textarea', name: 'notes', label: 'Notes' },
  ];
}

/** Same body as before: trimmed location, blank notes and an empty scope left out. */
export function toStockCountSessionInput(
  values: StockCountSessionFormValues,
): StockCountSessionCreateInput {
  return {
    locationId: values.locationId.trim(),
    notes: values.notes.trim() || undefined,
    productIds: values.productIds.length ? values.productIds : undefined,
  };
}
