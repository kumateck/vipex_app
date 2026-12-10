import { describe, expect, it } from 'bun:test';
import { CustomerType } from '@/features/customers/api';
import {
  CREDIT_FIELDS,
  EMPTY_CUSTOMER,
  customerUpsertSchema,
  toCustomerPayload,
} from './customer-upsert-form';

const valid = { ...EMPTY_CUSTOMER, fullname: ' Ama Mensah ', telephone: '0240000000' };

function messages(values: typeof EMPTY_CUSTOMER) {
  const result = customerUpsertSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe('customer upsert form', () => {
  it('requires a name and ten-digit phones', () => {
    expect(messages({ ...valid, fullname: '  ' })).toContain('Customer name is required');
    expect(messages({ ...valid, telephone: '024' })).toContain(
      'Telephone must be exactly 10 digits',
    );
    expect(messages({ ...valid, telephone2: '02' })).toContain(
      'Telephone 2 must be exactly 10 digits',
    );
  });

  it('rejects the same number twice', () => {
    expect(messages({ ...valid, telephone2: '0240000000' })).toContain(
      'Primary and secondary telephone cannot be the same',
    );
  });

  it('sends the same body as before', () => {
    expect(
      toCustomerPayload({
        ...valid,
        customerType: String(CustomerType.Business),
        creditEligible: 'yes',
        creditLimitCedis: '12.50',
        paymentTermsDays: 30,
      }),
    ).toEqual({
      fullname: 'Ama Mensah',
      telephone: '0240000000',
      telephone2: null,
      address: null,
      email: null,
      customerType: CustomerType.Business,
      creditEligible: true,
      creditLimitPsw: 1250,
      paymentTermsDays: 30,
    });
  });

  it('never makes a non-business customer credit eligible', () => {
    const payload = toCustomerPayload({ ...valid, creditEligible: 'yes', creditLimitCedis: 'x' });
    expect(payload.creditEligible).toBe(false);
    expect(payload.creditLimitPsw).toBe(0);
  });

  it('locks credit limit and terms unless a business customer is credit eligible', () => {
    const limit = CREDIT_FIELDS.find((field) => field.name === 'creditLimitCedis');
    const business = String(CustomerType.Business);
    expect(limit?.disabledWhen?.({ ...valid, customerType: business, creditEligible: 'yes' })).toBe(
      false,
    );
    expect(limit?.disabledWhen?.({ ...valid, creditEligible: 'yes' })).toBe(true);
    expect(limit?.disabledWhen?.({ ...valid, customerType: business })).toBe(true);
  });
});
