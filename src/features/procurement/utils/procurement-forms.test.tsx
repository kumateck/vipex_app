import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { FormProvider, useForm } from 'react-hook-form';
import { FormFields } from '@/shared/forms';
import {
  EMPTY_FLEET_POLICY,
  NO_SUPPLIER,
  fleetPolicyFields,
  fleetPolicyFormSchema,
  fleetPolicyToFormValues,
  toCreateFleetPolicyPayload,
  toUpdateFleetPolicyPayload,
} from './fleet-policy-form';
import {
  EMPTY_SUPPLIER,
  SUPPLIER_FIELDS,
  supplierFormSchema,
  supplierToFormValues,
  toSupplierPayload,
  type SupplierFormValues,
} from './supplier-form';
import { supplierQuoteFormSchema, toSupplierQuotePayload } from './supplier-quote-form';

const issues = (result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) =>
  Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  );

describe('supplier form', () => {
  it('sends the same trimmed body as before, with blanks as null', () => {
    const values = supplierFormSchema.parse({
      name: '  Accra Supplies ',
      contactPerson: ' ',
      email: ' ops@accra.test ',
      telephone: '024-000-0000',
      address: '',
    });
    expect(toSupplierPayload(values)).toEqual({
      name: 'Accra Supplies',
      contactPerson: null,
      email: 'ops@accra.test',
      telephone: '0240000000',
      address: null,
    });
  });

  it('keeps the old rules: name required, telephone empty or 10 digits', () => {
    const result = supplierFormSchema.safeParse({
      ...EMPTY_SUPPLIER,
      name: ' ',
      telephone: '02400',
    });
    expect(issues(result)).toEqual({
      name: 'Supplier name is required',
      telephone: 'Telephone must be exactly 10 digits',
    });
    expect(supplierFormSchema.safeParse({ ...EMPTY_SUPPLIER, name: 'A' }).success).toBe(true);
  });

  it('fills the edit form from the record', () => {
    expect(
      supplierToFormValues({
        id: 's1',
        name: 'Tema Parts',
        contactPerson: null,
        email: null,
        telephone: '0200000000',
        address: null,
        isActive: true,
        createdAt: '',
        updatedAt: '',
      }),
    ).toEqual({ ...EMPTY_SUPPLIER, name: 'Tema Parts', telephone: '0200000000' });
  });

  it('renders the five supplier fields with the digit-limited telephone', () => {
    function Harness() {
      const form = useForm<SupplierFormValues>({ defaultValues: EMPTY_SUPPLIER });
      return (
        <FormProvider {...form}>
          <FormFields fields={SUPPLIER_FIELDS} mode="create" />
        </FormProvider>
      );
    }
    const html = renderToStaticMarkup(<Harness />);
    for (const label of ['Supplier name', 'Contact person', 'Email', 'Telephone', 'Address']) {
      expect(html).toContain(label);
    }
    expect(html).toContain('maxLength="10"');
    expect(html).toContain('inputMode="numeric"');
  });
});

describe('fleet policy form', () => {
  const output = fleetPolicyFormSchema.parse({
    ...EMPTY_FLEET_POLICY,
    branchId: ' br_1 ',
    demandUrgency: '3',
    replenishMultiplier: 2,
    note: ' rush ',
  });

  it('builds the create body as before (always active, blank branch is global)', () => {
    expect(toCreateFleetPolicyPayload(output)).toEqual({
      branchId: 'br_1',
      preferredSupplierId: null,
      demandUrgency: 3,
      replenishMultiplier: 2,
      note: 'rush',
      isActive: true,
    });
    const global = fleetPolicyFormSchema.parse(EMPTY_FLEET_POLICY);
    expect(toCreateFleetPolicyPayload(global).branchId).toBeNull();
  });

  it('builds the update body without branch and with the status', () => {
    const body = toUpdateFleetPolicyPayload({
      ...output,
      isActive: false,
      preferredSupplierId: 'sup_1',
    });
    expect(body).toEqual({
      preferredSupplierId: 'sup_1',
      demandUrgency: 3,
      replenishMultiplier: 2,
      note: 'rush',
      isActive: false,
    });
  });

  it('rejects multipliers outside the API range 1 to 5 and empty values', () => {
    const check = (replenishMultiplier: unknown) =>
      issues(fleetPolicyFormSchema.safeParse({ ...EMPTY_FLEET_POLICY, replenishMultiplier }))
        .replenishMultiplier;
    expect(check(0)).toBe('Multiplier must be at least 1');
    expect(check(6)).toBe('Multiplier must be at most 5');
    expect(check(null)).toBe('Enter a multiplier from 1 to 5');
    expect(check('1e')).toBe('Enter a multiplier from 1 to 5');
    expect(check(5)).toBeUndefined();
  });

  it('shows branch on create only and status on edit only', () => {
    const names = (mode: 'create' | 'edit') =>
      fleetPolicyFields(mode, [], false).map((f) => f.name);
    expect(names('create')).toContain('branchId');
    expect(names('create')).not.toContain('isActive');
    expect(names('edit')).toContain('isActive');
    expect(names('edit')).not.toContain('branchId');
  });

  it('maps a policy with no supplier to the none option', () => {
    const values = fleetPolicyToFormValues({
      id: 'p1',
      companyId: 'c1',
      branchId: null,
      preferredSupplierId: null,
      preferredSupplierName: null,
      demandUrgency: 2,
      replenishMultiplier: 3,
      isActive: false,
      note: null,
      createdAt: '',
      updatedAt: '',
    });
    expect(values).toEqual({
      branchId: '',
      preferredSupplierId: NO_SUPPLIER,
      demandUrgency: '2',
      replenishMultiplier: 3,
      isActive: false,
      note: '',
    });
  });
});

describe('supplier quote form', () => {
  it('requires demand and supplier and the API bounds on quantity and cost', () => {
    const result = supplierQuoteFormSchema.safeParse({
      demandId: '',
      supplierId: '',
      quantity: 0,
      unitCostPsw: -1,
      note: '',
    });
    expect(issues(result)).toEqual({
      demandId: 'Select an approved demand',
      supplierId: 'Select a supplier',
      quantity: 'Quantity must be at least 1',
      unitCostPsw: 'Unit cost cannot be negative',
    });
  });

  it('keeps unit cost in pesewas and sends the same body as before', () => {
    const values = supplierQuoteFormSchema.parse({
      demandId: 'd1',
      supplierId: 's1',
      quantity: 4,
      unitCostPsw: 12550,
      note: '  ',
    });
    expect(toSupplierQuotePayload(values)).toEqual({
      demandId: 'd1',
      supplierId: 's1',
      quantity: 4,
      unitCostPsw: 12550,
      note: null,
    });
  });
});
