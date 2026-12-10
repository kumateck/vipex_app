import { z } from 'zod';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';
import { UNIT_OF_MEASURE_OPTIONS } from '@/features/inventory/products/components/inventory-product-columns';
import { convertToBaseUnits } from '@/shared/inventory/unit-conversion';
import type { ConversionRow } from './stock-form-units';

const optionalText = z
  .string()
  .max(2000, 'Must be 2000 characters or less')
  .optional()
  .or(z.literal(''));
const optionalNonNegativeIntegerString = z
  .string()
  .regex(/^\d+$/, 'Must be a non-negative whole number')
  .optional()
  .or(z.literal(''));

/**
 * Receipt acknowledgement (transfer receive, request line acknowledge): the same checks as
 * `acknowledgeStockTransferReceiptSchema`, with units held as select strings.
 */
export const receiptAcknowledgementFormSchema = z
  .object({
    receiveMode: z.enum(['full', 'partial']),
    partialReceivedQuantity: optionalNonNegativeIntegerString,
    partialQuantityUnitOfMeasure: z.string(),
    damagedQuantity: optionalNonNegativeIntegerString,
    damagedQuantityUnitOfMeasure: z.string(),
    missingQuantity: optionalNonNegativeIntegerString,
    missingQuantityUnitOfMeasure: z.string(),
    notes: optionalText,
  })
  .refine(
    (values) => {
      if (values.receiveMode === 'full') return true;
      return (
        !!values.partialReceivedQuantity && Number.parseInt(values.partialReceivedQuantity, 10) > 0
      );
    },
    {
      message: 'Partial received quantity must be greater than zero',
      path: ['partialReceivedQuantity'],
    },
  );

export type ReceiptAcknowledgementFormValues = z.input<typeof receiptAcknowledgementFormSchema>;

export const RECEIPT_UNIT_FIELD_NAMES = [
  'partialQuantityUnitOfMeasure',
  'damagedQuantityUnitOfMeasure',
  'missingQuantityUnitOfMeasure',
] as const;

export const RECEIPT_ACKNOWLEDGEMENT_FIELD_NAMES = [
  'receiveMode',
  'partialReceivedQuantity',
  'damagedQuantity',
  'missingQuantity',
  'notes',
  ...RECEIPT_UNIT_FIELD_NAMES,
] as const;

export function emptyReceiptAcknowledgement(baseUnit: number): ReceiptAcknowledgementFormValues {
  const unit = String(baseUnit);
  return {
    receiveMode: 'full',
    partialReceivedQuantity: '',
    partialQuantityUnitOfMeasure: unit,
    damagedQuantity: '',
    damagedQuantityUnitOfMeasure: unit,
    missingQuantity: '',
    missingQuantityUnitOfMeasure: unit,
    notes: '',
  };
}

/** The product's units smallest first; the base unit alone when it has no conversions. */
export function receiptUnitOptions(rows: ConversionRow[], baseUnit: number): SelectOption[] {
  const conversions = rows.length > 0 ? rows : [{ unitOfMeasure: baseUnit, factorToBase: 1 }];
  return [...conversions]
    .sort((a, b) => a.factorToBase - b.factorToBase)
    .map((item) => UNIT_OF_MEASURE_OPTIONS.find((option) => option.value === item.unitOfMeasure))
    .filter((item): item is (typeof UNIT_OF_MEASURE_OPTIONS)[number] => Boolean(item))
    .map((option) => ({ value: String(option.value), label: option.label }));
}

export interface ReceiptQuantities {
  receivedBase: number;
  damagedBase: number;
  missingBase: number;
  /** Received minus damaged and missing: what is accepted or acknowledged. */
  netBase: number;
  /** Still pending after this acknowledgement. */
  remainingBase: number;
}

function toBase(
  quantity: string | undefined,
  unit: string,
  baseUnit: number,
  rows: ConversionRow[],
) {
  const qty = Number.parseFloat(quantity || '0');
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  return convertToBaseUnits(qty, unit === '' ? baseUnit : Number(unit), rows);
}

/** Base-unit figures for the summary and the request body. */
export function receiptQuantities(
  values: Partial<ReceiptAcknowledgementFormValues>,
  pendingAckBase: number,
  baseUnit: number,
  rows: ConversionRow[],
): ReceiptQuantities {
  const receivedBase =
    values.receiveMode === 'partial'
      ? toBase(
          values.partialReceivedQuantity,
          values.partialQuantityUnitOfMeasure ?? '',
          baseUnit,
          rows,
        )
      : pendingAckBase;
  const damagedBase = toBase(
    values.damagedQuantity,
    values.damagedQuantityUnitOfMeasure ?? '',
    baseUnit,
    rows,
  );
  const missingBase = toBase(
    values.missingQuantity,
    values.missingQuantityUnitOfMeasure ?? '',
    baseUnit,
    rows,
  );
  return {
    receivedBase,
    damagedBase,
    missingBase,
    netBase: Math.max(0, receivedBase - damagedBase - missingBase),
    remainingBase: Math.max(0, pendingAckBase - receivedBase),
  };
}

/** Wording that differs between transfer receive and request line acknowledge. */
export interface ReceiptMessages {
  /** e.g. "pending receipt acknowledgement" */
  pending: string;
  /** e.g. "Accepted" */
  net: string;
}

export const TRANSFER_RECEIPT_MESSAGES: ReceiptMessages = {
  pending: 'pending receipt acknowledgement',
  net: 'Accepted',
};
export const REQUEST_RECEIPT_MESSAGES: ReceiptMessages = {
  pending: 'pending acknowledgement',
  net: 'Acknowledged',
};

/** The checks the forms ran before saving; the first failure is shown as a toast. */
export function receiptValidationMessage(
  quantities: ReceiptQuantities,
  pendingAckBase: number,
  messages: ReceiptMessages,
): string | undefined {
  const { receivedBase, damagedBase, missingBase, netBase } = quantities;
  if (pendingAckBase <= 0) return `No fulfilled quantity ${messages.pending}`;
  if (receivedBase <= 0) return 'Received quantity must be greater than zero';
  if (receivedBase > pendingAckBase) {
    return `Received quantity exceeds ${messages.pending} quantity`;
  }
  if (damagedBase + missingBase > receivedBase) {
    return 'Damaged + missing cannot exceed received quantity';
  }
  if (netBase <= 0) return `${messages.net} quantity after deductions must be greater than zero`;
  return undefined;
}

export const RECEIVE_MODE_OPTIONS: SelectOption[] = [
  { value: 'full', label: 'Full receipt' },
  { value: 'partial', label: 'Partial receipt' },
];

type Field = FormFieldConfig<ReceiptAcknowledgementFormValues>;
const isPartial = (values: ReceiptAcknowledgementFormValues) => values.receiveMode === 'partial';

/** Mode, then the partial quantity and unit (shown only for a partial receipt). */
export function receiptModeFields(unitOptions: SelectOption[]): Field[] {
  return [
    {
      type: 'select',
      name: 'receiveMode',
      label: 'Acknowledgement mode',
      options: RECEIVE_MODE_OPTIONS,
      placeholder: 'Select mode',
      span: 'full',
    },
    {
      type: 'text',
      name: 'partialReceivedQuantity',
      label: 'Received quantity',
      placeholder: 'e.g. 20',
      visibleWhen: isPartial,
    },
    {
      type: 'select',
      name: 'partialQuantityUnitOfMeasure',
      label: 'Received unit',
      options: unitOptions,
      placeholder: 'Select unit',
      visibleWhen: isPartial,
    },
  ];
}

export function receiptNotesField(label: string, placeholder: string): Field {
  return { type: 'textarea', name: 'notes', label, placeholder };
}
