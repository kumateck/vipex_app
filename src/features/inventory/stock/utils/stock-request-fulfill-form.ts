import { z } from 'zod';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';
import { UNIT_OF_MEASURE_OPTIONS } from '@/features/inventory/products/components/inventory-product-columns';
import { convertToBaseUnits } from '@/shared/inventory/unit-conversion';
import type { ConversionRow, ProductUnits } from './stock-form-units';

const positiveIntegerString = z
  .string()
  .regex(/^\d+$/, 'Must be a whole number')
  .refine((value) => Number.parseInt(value, 10) > 0, 'Must be greater than zero');

/** `fulfillStockRequestLineSchema` without the line and source (they come from the page). */
export const stockRequestFulfillFormSchema = z.object({
  fulfillQuantity: positiveIntegerString,
  fulfillQuantityUnitOfMeasure: z.string(),
  notes: z.string().max(2000, 'Must be 2000 characters or less').optional().or(z.literal('')),
});

export type StockRequestFulfillFormValues = z.input<typeof stockRequestFulfillFormSchema>;

export const STOCK_REQUEST_FULFILL_FIELD_NAMES = [
  'fulfillQuantity',
  'fulfillQuantityUnitOfMeasure',
  'notes',
] as const;

export const EXCEEDS_AVAILABLE_MESSAGE =
  'Quantity exceeds available source stock for this request line.';

export function emptyStockRequestFulfill(product: ProductUnits | undefined) {
  return {
    fulfillQuantity: '',
    fulfillQuantityUnitOfMeasure: String(product?.unitOfMeasure ?? 0),
    notes: '',
  } satisfies StockRequestFulfillFormValues;
}

/** The product's units in their stored order (as the old select listed them). */
export function fulfillUnitOptions(product: ProductUnits | undefined): SelectOption[] {
  const conversions = product?.unitConversions ?? [
    { unitOfMeasure: product?.unitOfMeasure ?? 0, factorToBase: '1' },
  ];
  return conversions
    .map((item) => UNIT_OF_MEASURE_OPTIONS.find((option) => option.value === item.unitOfMeasure))
    .filter((item): item is (typeof UNIT_OF_MEASURE_OPTIONS)[number] => Boolean(item))
    .map((option) => ({ value: String(option.value), label: option.label }));
}

/** Entered quantity in base units; 0 while the quantity is empty. */
export function fulfillBaseQuantity(
  quantity: string | undefined,
  unit: string | undefined,
  product: ProductUnits | undefined,
  rows: ConversionRow[],
): number {
  if (!quantity) return 0;
  const sourceUnit = unit ? Number(unit) : (product?.unitOfMeasure ?? 0);
  return convertToBaseUnits(Number.parseFloat(quantity || '0'), sourceUnit, rows);
}

/** Body of the line fulfilment: base quantity from the request's source location. */
export function toStockRequestFulfillBody(
  values: StockRequestFulfillFormValues,
  context: { lineId: string; fromLocationId: string; fulfillBase: number },
) {
  return {
    lineId: context.lineId,
    fromLocationId: context.fromLocationId,
    fulfillQuantity: String(context.fulfillBase),
    notes: values.notes,
  };
}

export function stockRequestFulfillFields(
  quantityField: FormFieldConfig<StockRequestFulfillFormValues>,
  unitOptions: SelectOption[],
): FormFieldConfig<StockRequestFulfillFormValues>[] {
  return [
    quantityField,
    {
      type: 'select',
      name: 'fulfillQuantityUnitOfMeasure',
      label: 'Unit',
      options: unitOptions,
      placeholder: 'Select unit',
    },
    {
      type: 'textarea',
      name: 'notes',
      label: 'Notes (optional)',
      placeholder: 'Optional',
      span: 'full',
    },
  ];
}
