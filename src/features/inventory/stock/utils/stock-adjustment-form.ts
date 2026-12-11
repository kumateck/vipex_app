import { z } from 'zod';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';
import { STOCK_ADJUSTMENT_REASON_OPTIONS } from '../constants/stock-options';
import {
  createStockAdjustmentSchema,
  type CreateStockAdjustmentFormValues,
} from '../schemas/stock-forms.schema';
import {
  quantityUnitField,
  stockItemFields,
  type StockItemFieldOptions,
} from './stock-item-fields';
import {
  toBaseQuantity,
  toSelectOptions,
  unitFromSelect,
  type ProductUnits,
} from './stock-form-units';

/** Same rules as `createStockAdjustmentSchema`; the selects hold strings. */
export const stockAdjustmentFormSchema = createStockAdjustmentSchema.extend({
  reason: z.string(),
  quantityUnitOfMeasure: z.string(),
});

export type StockAdjustmentFormValues = z.infer<typeof stockAdjustmentFormSchema>;

export const EMPTY_STOCK_ADJUSTMENT: StockAdjustmentFormValues = {
  productId: '',
  locationId: '',
  reason: '0',
  quantityUnitOfMeasure: '0',
  quantityChange: '',
  notes: '',
};

const REASON_OPTIONS = toSelectOptions(STOCK_ADJUSTMENT_REASON_OPTIONS);

export function stockAdjustmentFields(
  lookups: StockItemFieldOptions,
  unitOptions: SelectOption[],
): FormFieldConfig<StockAdjustmentFormValues>[] {
  return [
    ...stockItemFields<StockAdjustmentFormValues>(lookups),
    {
      type: 'select',
      name: 'reason',
      label: 'Reason',
      placeholder: 'Select reason',
      options: REASON_OPTIONS,
      searchable: true,
    },
    {
      type: 'text',
      name: 'quantityChange',
      label: 'Quantity change',
      placeholder: 'e.g. -2 or 5',
      required: true,
    },
    quantityUnitField<StockAdjustmentFormValues>('quantityUnitOfMeasure', unitOptions),
    { type: 'textarea', name: 'notes', label: 'Notes', placeholder: 'Optional', span: 'full' },
  ];
}

export const STOCK_ADJUSTMENT_FIELD_NAMES = Object.keys(EMPTY_STOCK_ADJUSTMENT);

/** Same body as before: the signed change converted to base units, sign kept. */
export function toStockAdjustmentInput(
  values: StockAdjustmentFormValues,
  product: ProductUnits | undefined,
): CreateStockAdjustmentFormValues {
  const numericInput = Number.parseFloat(values.quantityChange);
  const sign = numericInput < 0 ? -1 : 1;
  const quantityUnitOfMeasure = unitFromSelect(values.quantityUnitOfMeasure);
  const baseQuantity = toBaseQuantity(product, Math.abs(numericInput), quantityUnitOfMeasure);
  return {
    ...values,
    reason: Number(values.reason),
    quantityUnitOfMeasure,
    quantityChange: String(sign * baseQuantity),
  };
}
