import { z } from 'zod';
import type { FormFieldConfig } from '@/shared/forms';

const requiredNumber = (message: string, min: number, minMessage: string) =>
  z
    .number({ error: message })
    .min(min, minMessage)
    .nullable()
    .refine((value) => value !== null, message);

export const supplierQuoteFormSchema = z.object({
  demandId: z.string().min(1, 'Select an approved demand'),
  supplierId: z.string().min(1, 'Select a supplier'),
  // Same bounds the API enforces: quantity ≥ 1, unit cost ≥ 0 pesewas.
  quantity: requiredNumber('Enter a quantity', 1, 'Quantity must be at least 1'),
  unitCostPsw: requiredNumber('Enter the unit cost', 0, 'Unit cost cannot be negative'),
  note: z.string(),
});

export type SupplierQuoteFormValues = z.input<typeof supplierQuoteFormSchema>;
type SupplierQuoteOutput = z.output<typeof supplierQuoteFormSchema>;

export const EMPTY_SUPPLIER_QUOTE: SupplierQuoteFormValues = {
  demandId: '',
  supplierId: '',
  quantity: 1,
  unitCostPsw: 0,
  note: '',
};

export function supplierQuoteFields(
  demands: readonly { id: string; demandNo: string; itemName: string }[],
  suppliers: readonly { id: string; name: string }[],
  loading: { demands: boolean; suppliers: boolean },
): FormFieldConfig<SupplierQuoteFormValues>[] {
  return [
    {
      type: 'select',
      name: 'demandId',
      searchable: true,
      label: 'Approved demand',
      required: true,
      placeholder: 'Select approved demand',
      loading: loading.demands,
      options: demands.map((demand) => ({
        value: demand.id,
        label: `${demand.demandNo} - ${demand.itemName}`,
      })),
    },
    {
      type: 'select',
      name: 'supplierId',
      searchable: true,
      label: 'Supplier',
      required: true,
      placeholder: 'Select supplier',
      loading: loading.suppliers,
      options: suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name })),
    },
    { type: 'number', name: 'quantity', label: 'Quantity', min: 1, required: true },
    {
      type: 'number',
      name: 'unitCostPsw',
      label: 'Unit cost (pesewas)',
      min: 0,
      step: 1,
      required: true,
      description: 'In pesewas: GH₵ 1.00 is 100.',
    },
    { type: 'text', name: 'note', label: 'Note', span: 'full' },
  ];
}

/** Request body identical to the pre-builder page. */
export function toSupplierQuotePayload(values: SupplierQuoteOutput) {
  return {
    demandId: values.demandId,
    supplierId: values.supplierId,
    quantity: values.quantity,
    unitCostPsw: values.unitCostPsw,
    note: values.note.trim() || null,
  };
}
