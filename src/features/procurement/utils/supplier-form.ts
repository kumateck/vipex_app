import { z } from 'zod';
import type { FormFieldConfig } from '@/shared/forms';
import {
  PHONE_DIGITS,
  isOptionalTenDigitPhone,
  limitPhoneDigits,
  normalizePhoneDigits,
  phoneLengthMessage,
} from '@/lib/phone';
import type { ProcurementSupplier } from '../api/procurement.api';

export const supplierFormSchema = z.object({
  name: z.string().refine((value) => value.trim().length > 0, 'Supplier name is required'),
  contactPerson: z.string(),
  email: z.string(),
  telephone: z.string().refine(isOptionalTenDigitPhone, phoneLengthMessage()),
  address: z.string(),
});

export type SupplierFormValues = z.infer<typeof supplierFormSchema>;

export const EMPTY_SUPPLIER: SupplierFormValues = {
  name: '',
  contactPerson: '',
  email: '',
  telephone: '',
  address: '',
};

export const SUPPLIER_FIELDS: FormFieldConfig<SupplierFormValues>[] = [
  { type: 'text', name: 'name', label: 'Supplier name', required: true },
  { type: 'text', name: 'contactPerson', label: 'Contact person' },
  { type: 'email', name: 'email', label: 'Email', autoComplete: 'email' },
  {
    type: 'tel',
    name: 'telephone',
    label: 'Telephone',
    inputMode: 'numeric',
    autoComplete: 'tel',
    maxLength: PHONE_DIGITS,
    placeholder: '0240000000',
    normalize: limitPhoneDigits,
  },
  { type: 'textarea', name: 'address', label: 'Address', rows: 3 },
];

export const SUPPLIER_FIELD_NAMES = SUPPLIER_FIELDS.map((field) => field.name);

/** Same body the API received before the form builder: trimmed, blanks sent as `null`. */
export function toSupplierPayload(values: SupplierFormValues) {
  return {
    name: values.name.trim(),
    contactPerson: values.contactPerson.trim() || null,
    email: values.email.trim() || null,
    telephone: normalizePhoneDigits(values.telephone) || null,
    address: values.address.trim() || null,
  };
}

export function supplierToFormValues(supplier: ProcurementSupplier): SupplierFormValues {
  return {
    name: supplier.name,
    contactPerson: supplier.contactPerson ?? '',
    email: supplier.email ?? '',
    telephone: supplier.telephone ?? '',
    address: supplier.address ?? '',
  };
}
