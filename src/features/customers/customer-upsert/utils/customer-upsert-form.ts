import { z } from 'zod';
import type { FormFieldConfig } from '@/shared/forms';
import {
  PHONE_DIGITS,
  isOptionalTenDigitPhone,
  limitPhoneDigits,
  normalizePhoneDigits,
  phoneLengthMessage,
} from '@/lib/phone';
import { CUSTOMER_TYPE_OPTIONS } from '@/shared/customers/customer-types';
import { CustomerType, type Customer } from '@/features/customers/api';

export const BUSINESS_CUSTOMER_TYPE = String(CustomerType.Business);
const BUSINESS = BUSINESS_CUSTOMER_TYPE;

export const customerUpsertSchema = z
  .object({
    fullname: z.string().refine((value) => value.trim().length > 0, 'Customer name is required'),
    telephone: z.string().refine(isOptionalTenDigitPhone, phoneLengthMessage()),
    telephone2: z.string().refine(isOptionalTenDigitPhone, phoneLengthMessage('Telephone 2')),
    email: z.string(),
    address: z.string(),
    customerType: z.string(),
    creditEligible: z.enum(['yes', 'no']),
    creditLimitCedis: z.string(),
    paymentTermsDays: z.number({ message: 'Enter a number of days' }).min(0).nullable(),
  })
  .superRefine((values, ctx) => {
    const primary = normalizePhoneDigits(values.telephone);
    if (primary && primary === normalizePhoneDigits(values.telephone2)) {
      ctx.addIssue({
        code: 'custom',
        path: ['telephone2'],
        message: 'Primary and secondary telephone cannot be the same',
      });
    }
  });

export type CustomerUpsertValues = z.infer<typeof customerUpsertSchema>;

export const EMPTY_CUSTOMER: CustomerUpsertValues = {
  fullname: '',
  telephone: '',
  telephone2: '',
  email: '',
  address: '',
  customerType: String(CustomerType.Individual),
  creditEligible: 'no',
  creditLimitCedis: '0',
  paymentTermsDays: 0,
};

const phoneField = {
  type: 'tel',
  inputMode: 'numeric',
  maxLength: PHONE_DIGITS,
  normalize: limitPhoneDigits,
} as const;
const creditOff = (values: CustomerUpsertValues) =>
  values.customerType !== BUSINESS || values.creditEligible !== 'yes';

export const CONTACT_FIELDS: FormFieldConfig<CustomerUpsertValues>[] = [
  {
    type: 'text',
    name: 'fullname',
    label: 'Fullname / Business name',
    required: true,
    span: 'full',
  },
  { ...phoneField, name: 'telephone', label: 'Telephone', placeholder: '0240000000' },
  { ...phoneField, name: 'telephone2', label: 'Telephone 2', placeholder: '0240000001' },
  { type: 'email', name: 'email', label: 'Email', autoComplete: 'email', span: 'full' },
  { type: 'text', name: 'address', label: 'Address', span: 'full' },
];

export const CREDIT_FIELDS: FormFieldConfig<CustomerUpsertValues>[] = [
  {
    type: 'select',
    name: 'customerType',
    label: 'Customer Type',
    placeholder: 'Select customer type',
    options: CUSTOMER_TYPE_OPTIONS.map((o) => ({ value: String(o.value), label: o.label })),
  },
  {
    type: 'select',
    name: 'creditEligible',
    label: 'Credit Eligible',
    placeholder: 'Select eligibility',
    options: [
      { value: 'no', label: 'No' },
      { value: 'yes', label: 'Yes' },
    ],
    description: 'Only business customers can buy on credit.',
    disabledWhen: (values) => values.customerType !== BUSINESS,
  },
  {
    type: 'currency',
    name: 'creditLimitCedis',
    label: 'Credit Limit (GHS)',
    disabledWhen: creditOff,
  },
  {
    type: 'number',
    name: 'paymentTermsDays',
    label: 'Payment Terms (days)',
    min: 0,
    disabledWhen: creditOff,
  },
];

export const CUSTOMER_FIELD_NAMES = [...CONTACT_FIELDS, ...CREDIT_FIELDS].map((f) => f.name);

/** Same body the API received before: trimmed, blanks as `null`, money in pesewas. */
export function toCustomerPayload(values: CustomerUpsertValues) {
  const customerType = Number(values.customerType) as CustomerType;
  const limit = Number(values.creditLimitCedis);
  return {
    fullname: values.fullname.trim(),
    telephone: normalizePhoneDigits(values.telephone) || null,
    telephone2: normalizePhoneDigits(values.telephone2) || null,
    address: values.address.trim() || null,
    email: values.email.trim() || null,
    customerType,
    // A customer that is not a business is never credit eligible (as before).
    creditEligible: customerType === CustomerType.Business && values.creditEligible === 'yes',
    creditLimitPsw: Math.max(Math.round((Number.isNaN(limit) ? 0 : limit) * 100), 0),
    paymentTermsDays: Math.max(Math.trunc(values.paymentTermsDays ?? 0), 0),
  };
}

export function customerToFormValues(customer: Customer): CustomerUpsertValues {
  return {
    fullname: customer.fullname ?? '',
    telephone: customer.telephone ?? '',
    telephone2: customer.telephone2 ?? '',
    email: customer.email ?? '',
    address: customer.address ?? '',
    customerType: String(customer.customerType),
    creditEligible: customer.creditEligible ? 'yes' : 'no',
    creditLimitCedis: String((customer.creditLimitPsw ?? 0) / 100),
    paymentTermsDays: customer.paymentTermsDays ?? 0,
  };
}
