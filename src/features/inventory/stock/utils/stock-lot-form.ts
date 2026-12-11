import { z } from 'zod';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';
import type { StockLotCreateInput } from '../types/inventory-stock.types';
import {
  quantityUnitField,
  stockItemFields,
  type StockItemFieldOptions,
} from './stock-item-fields';
import { toBaseQuantity, unitFromSelect, type ProductUnits } from './stock-form-units';

/** The checks the page made before saving, now shown under each field. */
export const stockLotFormSchema = z.object({
  productId: z.string().min(1, 'Please select a product'),
  locationId: z.string().min(1, 'Please select a location'),
  batchNumber: z.string().min(1, 'Required'),
  quantityOnHand: z.string().refine((value) => {
    const quantity = Number.parseFloat(value);
    return Number.isFinite(quantity) && quantity > 0;
  }, 'Please enter a valid quantity'),
  quantityUnitOfMeasure: z.string(),
  expiryDate: z.date().optional(),
  notes: z.string(),
});

export type StockLotFormValues = z.infer<typeof stockLotFormSchema>;

export const EMPTY_STOCK_LOT: StockLotFormValues = {
  productId: '',
  locationId: '',
  batchNumber: '',
  quantityOnHand: '',
  quantityUnitOfMeasure: '0',
  expiryDate: undefined,
  notes: '',
};

export const stockLotProductLabel = (product: { name: string; sku: string }) =>
  `${product.name} (${product.sku})`;

export function stockLotFields(
  lookups: StockItemFieldOptions,
  unitOptions: SelectOption[],
): FormFieldConfig<StockLotFormValues>[] {
  return [
    ...stockItemFields<StockLotFormValues>(lookups),
    { type: 'text', name: 'batchNumber', label: 'Batch Number', required: true },
    {
      type: 'text',
      name: 'quantityOnHand',
      label: 'Quantity',
      inputMode: 'numeric',
      required: true,
    },
    {
      ...quantityUnitField<StockLotFormValues>('quantityUnitOfMeasure', unitOptions),
      disabledWhen: (values) => !values.productId,
    },
    { type: 'date', name: 'expiryDate', label: 'Expiry Date' },
    { type: 'text', name: 'notes', label: 'Notes' },
  ];
}

export const STOCK_LOT_FIELD_NAMES = Object.keys(EMPTY_STOCK_LOT);

/** The picked day as UTC midnight, as the page sent it before. */
function toExpiryIso(date: Date | undefined): string | undefined {
  if (!date) return undefined;
  const day = date.toISOString().slice(0, 10);
  return new Date(`${day}T00:00:00.000Z`).toISOString();
}

/** Same body as before: quantity in base units, blank notes and expiry left out. */
export function toStockLotInput(
  values: StockLotFormValues,
  product: ProductUnits | undefined,
): StockLotCreateInput {
  const baseQuantity = toBaseQuantity(
    product,
    Number.parseFloat(values.quantityOnHand),
    unitFromSelect(values.quantityUnitOfMeasure),
  );
  return {
    productId: values.productId,
    locationId: values.locationId,
    batchNumber: values.batchNumber,
    quantityOnHand: String(baseQuantity),
    expiryDate: toExpiryIso(values.expiryDate),
    notes: values.notes || undefined,
  };
}
