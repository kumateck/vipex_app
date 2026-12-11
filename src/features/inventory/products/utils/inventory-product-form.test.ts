import { describe, expect, it } from 'bun:test';
import {
  EMPTY_INVENTORY_PRODUCT,
  UNCATEGORIZED_VALUE,
  inventoryProductFormSchema,
  inventoryProductMainFields,
  inventoryProductToFormValues,
  toInventoryProductMutationInput,
} from './inventory-product-form';

const issues = (mode: 'create' | 'edit', input: unknown) =>
  Object.fromEntries(
    (inventoryProductFormSchema(mode).safeParse(input).error?.issues ?? []).map((issue) => [
      issue.path.join('.'),
      issue.message,
    ]),
  );

describe('inventory product form', () => {
  it('builds the create body as before', () => {
    const values = inventoryProductFormSchema('create').parse({
      ...EMPTY_INVENTORY_PRODUCT,
      sku: 'SKU-1',
      name: 'Tape',
      unitOfMeasure: '0',
      isRecoverable: 'yes',
      unitConversions: [{ unitOfMeasure: '6', factorToBase: '12' }],
      minStockLevel: '10',
    });
    expect(toInventoryProductMutationInput('create', values)).toEqual({
      categoryId: '',
      sku: 'SKU-1',
      name: 'Tape',
      description: '',
      unitOfMeasure: 0,
      isRecoverable: true,
      unitConversions: [{ unitOfMeasure: 6, factorToBase: '12' }],
      minStockLevel: '10',
    });
  });

  it('builds the edit body without the SKU', () => {
    const values = inventoryProductFormSchema('edit').parse({
      ...EMPTY_INVENTORY_PRODUCT,
      categoryId: 'cat1',
      name: 'Tape',
    });
    expect(toInventoryProductMutationInput('edit', values)).toEqual({
      categoryId: 'cat1',
      name: 'Tape',
      description: '',
      unitOfMeasure: 0,
      isRecoverable: false,
      unitConversions: [],
      minStockLevel: '',
    });
  });

  it('keeps the old rules and messages', () => {
    expect(issues('create', EMPTY_INVENTORY_PRODUCT)).toEqual({
      sku: 'Required',
      name: 'Required',
    });
    expect(
      issues('edit', {
        ...EMPTY_INVENTORY_PRODUCT,
        name: 'A',
        minStockLevel: '-1',
        unitConversions: [
          { unitOfMeasure: '0', factorToBase: '1' },
          { unitOfMeasure: '1', factorToBase: '5' },
          { unitOfMeasure: '2', factorToBase: '12' },
        ],
      }),
    ).toMatchObject({
      minStockLevel: 'Must be a non-negative number',
      'unitConversions.0.unitOfMeasure': 'Conversion unit cannot match base unit',
      unitConversions: 'Conversion factors must form a divisible chain',
    });
    expect(
      issues('edit', {
        ...EMPTY_INVENTORY_PRODUCT,
        name: 'A',
        unitConversions: [
          { unitOfMeasure: '1', factorToBase: '5' },
          { unitOfMeasure: '2', factorToBase: '12' },
        ],
      }),
    ).toEqual({ unitConversions: 'Conversion factors must form a divisible chain' });
  });

  it('prefills edit values and hides SKU on edit', () => {
    expect(
      inventoryProductToFormValues({
        name: 'Tape',
        categoryId: null as unknown as string,
        unitOfMeasure: 1,
        isRecoverable: true,
        unitConversions: [
          { unitOfMeasure: 1, factorToBase: '1' },
          { unitOfMeasure: 2, factorToBase: '10' },
        ],
        minStockLevel: '5',
      }),
    ).toEqual({
      ...EMPTY_INVENTORY_PRODUCT,
      categoryId: UNCATEGORIZED_VALUE,
      name: 'Tape',
      unitOfMeasure: '1',
      isRecoverable: 'yes',
      unitConversions: [{ unitOfMeasure: '2', factorToBase: '10' }],
      minStockLevel: '5',
    });
    const names = (mode: 'create' | 'edit') =>
      inventoryProductMainFields(mode, [], false).map((field) => field.name);
    expect(names('create')).toContain('sku');
    expect(names('edit')).not.toContain('sku');
  });
});
