import { z } from 'zod';
import type { FormFieldConfig } from '@/shared/forms';
import { STOCK_TRANSFER_STATUS_OPTIONS } from '../constants/stock-options';
import type { UpdateStockTransferFormValues } from '../schemas/stock-forms.schema';
import { toSelectOptions } from './stock-form-units';

/** Same rules as `updateStockTransferSchema`; the status select holds a string. */
export const stockTransferStatusFormSchema = z
  .object({
    status: z.string(),
    fulfillQuantity: z
      .string()
      .regex(/^\d+$/, 'Must be a non-negative whole number')
      .optional()
      .or(z.literal('')),
  })
  .refine((values) => values.status !== '' || !!values.fulfillQuantity, {
    message: 'Provide a status or fulfillment quantity',
    path: ['status'],
  });

export type StockTransferStatusFormValues = z.infer<typeof stockTransferStatusFormSchema>;

export function stockTransferStatusDefaults(status: number | undefined) {
  return {
    status: String(status ?? 0),
    fulfillQuantity: '',
  } satisfies StockTransferStatusFormValues;
}

export const STOCK_TRANSFER_STATUS_FIELD_NAMES = ['status', 'fulfillQuantity'];

export const STOCK_TRANSFER_STATUS_FIELDS: FormFieldConfig<StockTransferStatusFormValues>[] = [
  {
    type: 'text',
    name: 'fulfillQuantity',
    label: 'Fulfill Quantity (optional)',
    placeholder: '0',
    inputMode: 'numeric',
  },
  {
    type: 'select',
    name: 'status',
    label: 'Status',
    placeholder: 'Select status',
    options: toSelectOptions(STOCK_TRANSFER_STATUS_OPTIONS),
  },
];

/** Same body as before: the status number and the entered fulfil quantity. */
export function toStockTransferUpdateInput(
  values: StockTransferStatusFormValues,
): UpdateStockTransferFormValues {
  return {
    status: values.status === '' ? undefined : Number(values.status),
    fulfillQuantity: values.fulfillQuantity,
  };
}
