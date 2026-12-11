import { z } from 'zod';
import { StockMovementType } from '@/db/schemas/enums';
import type { FormFieldConfig } from '@/shared/forms';
import { STOCK_MOVEMENT_TYPE_OPTIONS } from '../constants/stock-options';
import {
  createStockMovementSchema,
  type CreateStockMovementFormValues,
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

/** Same rules as `createStockMovementSchema`; the selects hold strings. */
export const stockMovementFormSchema = createStockMovementSchema.extend({
  movementType: z.string(),
  quantityUnitOfMeasure: z.string(),
});

export type StockMovementFormValues = z.infer<typeof stockMovementFormSchema>;

export const EMPTY_STOCK_MOVEMENT: StockMovementFormValues = {
  productId: '',
  locationId: '',
  movementType: String(StockMovementType.ISSUE),
  quantityUnitOfMeasure: '0',
  quantity: '',
  referenceId: '',
  referenceType: '',
  notes: '',
};

/** Receipts come from stock lots, so the movement form does not offer them. */
const MOVEMENT_TYPE_OPTIONS = toSelectOptions(
  STOCK_MOVEMENT_TYPE_OPTIONS.filter((option) => option.value !== StockMovementType.RECEIPT),
);

export function stockMovementFields(
  lookups: StockItemFieldOptions,
  unitOptions: ReturnType<typeof toSelectOptions>,
): FormFieldConfig<StockMovementFormValues>[] {
  return [
    ...stockItemFields<StockMovementFormValues>(lookups),
    {
      type: 'select',
      name: 'movementType',
      label: 'Movement type',
      placeholder: 'Select movement type',
      options: MOVEMENT_TYPE_OPTIONS,
      searchable: true,
      description: 'Receipts are created from Stock Lots to keep inbound stock consistent.',
    },
    { type: 'text', name: 'quantity', label: 'Quantity', placeholder: 'e.g. 10', required: true },
    quantityUnitField<StockMovementFormValues>('quantityUnitOfMeasure', unitOptions),
    { type: 'text', name: 'referenceId', label: 'Reference ID', placeholder: 'Optional' },
    { type: 'text', name: 'referenceType', label: 'Reference type', placeholder: 'Optional' },
    { type: 'textarea', name: 'notes', label: 'Notes', placeholder: 'Optional', span: 'full' },
  ];
}

export const STOCK_MOVEMENT_FIELD_NAMES = Object.keys(EMPTY_STOCK_MOVEMENT);

/** Same body as before: the entered quantity converted to base units. */
export function toStockMovementInput(
  values: StockMovementFormValues,
  product: ProductUnits | undefined,
): CreateStockMovementFormValues {
  const quantityUnitOfMeasure = unitFromSelect(values.quantityUnitOfMeasure);
  const baseQuantity = toBaseQuantity(
    product,
    Number.parseFloat(values.quantity),
    quantityUnitOfMeasure,
  );
  return {
    ...values,
    movementType: Number(values.movementType),
    quantityUnitOfMeasure,
    quantity: String(baseQuantity),
  };
}
