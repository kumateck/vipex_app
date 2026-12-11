import { describe, expect, it } from 'bun:test';
import {
  EMPTY_STOCK_ADJUSTMENT,
  stockAdjustmentFormSchema,
  toStockAdjustmentInput,
} from './stock-adjustment-form';
import {
  DEFAULT_STOCK_ALLOCATION_POLICY,
  stockAllocationPolicyFormSchema,
  stockAllocationPolicyToFormValues,
  toStockAllocationPolicyInput,
} from './stock-allocation-policy-form';
import {
  EMPTY_STOCK_COUNT_SESSION,
  stockCountSessionFormSchema,
  toStockCountSessionInput,
} from './stock-count-session-form';
import { productUnitOptions } from './stock-form-units';
import { EMPTY_STOCK_LOT, stockLotFormSchema, toStockLotInput } from './stock-lot-form';
import {
  EMPTY_MAINTENANCE_RESOLUTION,
  EMPTY_STOCK_MAINTENANCE,
  resolveStockMaintenanceSchema,
  stockMaintenanceFormSchema,
  toStockMaintenanceInput,
} from './stock-maintenance-form';
import {
  EMPTY_STOCK_MOVEMENT,
  stockMovementFormSchema,
  toStockMovementInput,
} from './stock-movement-form';
import {
  stockTransferStatusDefaults,
  stockTransferStatusFormSchema,
  toStockTransferUpdateInput,
} from './stock-transfer-status-form';

/** Piece is the base unit (1); a box (1) holds 12 pieces. */
const product = {
  unitOfMeasure: 0,
  unitConversions: [
    { unitOfMeasure: 1, factorToBase: '12' },
    { unitOfMeasure: 0, factorToBase: '1' },
  ],
};

const issues = (result: { error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  );

describe('stock form units', () => {
  it('lists the product units smallest first, all units without a product', () => {
    expect(productUnitOptions(product).map((option) => option.value)).toEqual(['0', '1']);
    expect(productUnitOptions(undefined)).toHaveLength(8);
  });
});

describe('stock movement form', () => {
  it('sends the quantity in base units with the numeric type and unit', () => {
    const values = stockMovementFormSchema.parse({
      ...EMPTY_STOCK_MOVEMENT,
      productId: 'p1',
      locationId: 'l1',
      quantity: '2',
      quantityUnitOfMeasure: '1',
      referenceType: 'GRN',
    });
    expect(toStockMovementInput(values, product)).toEqual({
      productId: 'p1',
      locationId: 'l1',
      movementType: 1,
      quantityUnitOfMeasure: 1,
      quantity: '24',
      referenceId: '',
      referenceType: 'GRN',
      notes: '',
    });
  });

  it('requires product, location and a quantity', () => {
    expect(issues(stockMovementFormSchema.safeParse(EMPTY_STOCK_MOVEMENT))).toEqual({
      productId: 'Required',
      locationId: 'Required',
      quantity: 'Must be a non-negative number',
    });
  });
});

describe('stock adjustment form', () => {
  it('keeps the sign and converts the size to base units', () => {
    const values = stockAdjustmentFormSchema.parse({
      ...EMPTY_STOCK_ADJUSTMENT,
      productId: 'p1',
      locationId: 'l1',
      reason: '1',
      quantityChange: '-3',
      quantityUnitOfMeasure: '1',
    });
    expect(toStockAdjustmentInput(values, product)).toEqual({
      productId: 'p1',
      locationId: 'l1',
      reason: 1,
      quantityUnitOfMeasure: 1,
      quantityChange: '-36',
      notes: '',
    });
  });

  it('requires a signed number', () => {
    expect(
      issues(
        stockAdjustmentFormSchema.safeParse({
          ...EMPTY_STOCK_ADJUSTMENT,
          productId: 'p',
          locationId: 'l',
        }),
      ),
    ).toEqual({ quantityChange: 'Must be a number' });
  });
});

describe('stock maintenance forms', () => {
  it('creates with the numeric issue type', () => {
    const values = stockMaintenanceFormSchema.parse({
      ...EMPTY_STOCK_MAINTENANCE,
      productId: 'p1',
      locationId: 'l1',
      issueType: '2',
      quantity: '4',
    });
    expect(toStockMaintenanceInput(values)).toEqual({
      productId: 'p1',
      locationId: 'l1',
      issueType: 2,
      quantity: '4',
      notes: '',
    });
    expect(issues(stockMaintenanceFormSchema.safeParse(EMPTY_STOCK_MAINTENANCE)).quantity).toBe(
      'Must be greater than zero',
    );
  });

  it('resolves with the entered quantities unchanged', () => {
    const body = resolveStockMaintenanceSchema.parse({
      ...EMPTY_MAINTENANCE_RESOLUTION,
      quantityReturned: '1',
    });
    expect(body).toEqual({ quantityReturned: '1', quantityDisposed: '', notes: '' });
    expect(
      issues(
        resolveStockMaintenanceSchema.safeParse({
          ...EMPTY_MAINTENANCE_RESOLUTION,
          quantityDisposed: 'x',
        }),
      ),
    ).toEqual({ quantityDisposed: 'Must be a non-negative whole number' });
  });
});

describe('stock transfer dispatch form', () => {
  it('sends the status number and fulfil quantity', () => {
    const values = stockTransferStatusFormSchema.parse({
      ...stockTransferStatusDefaults(1),
      fulfillQuantity: '5',
    });
    expect(toStockTransferUpdateInput(values)).toEqual({ status: 1, fulfillQuantity: '5' });
    expect(
      issues(stockTransferStatusFormSchema.safeParse({ status: '1', fulfillQuantity: '1.5' })),
    ).toEqual({ fulfillQuantity: 'Must be a non-negative whole number' });
  });
});

describe('stock lot form', () => {
  it('sends base quantity and the expiry day as UTC midnight', () => {
    const values = stockLotFormSchema.parse({
      ...EMPTY_STOCK_LOT,
      productId: 'p1',
      locationId: 'l1',
      batchNumber: 'B-1',
      quantityOnHand: '2',
      quantityUnitOfMeasure: '1',
      expiryDate: new Date('2027-03-04T00:00:00.000Z'),
    });
    expect(toStockLotInput(values, product)).toEqual({
      productId: 'p1',
      locationId: 'l1',
      batchNumber: 'B-1',
      quantityOnHand: '24',
      expiryDate: '2027-03-04T00:00:00.000Z',
      notes: undefined,
    });
  });

  it('shows the old checks under the fields', () => {
    expect(
      issues(stockLotFormSchema.safeParse({ ...EMPTY_STOCK_LOT, quantityOnHand: '0' })),
    ).toEqual({
      productId: 'Please select a product',
      locationId: 'Please select a location',
      batchNumber: 'Required',
      quantityOnHand: 'Please enter a valid quantity',
    });
  });
});

describe('stock count session form', () => {
  it('trims and leaves out blank notes and an empty scope', () => {
    expect(toStockCountSessionInput({ locationId: ' l1 ', notes: ' ', productIds: [] })).toEqual({
      locationId: 'l1',
      notes: undefined,
      productIds: undefined,
    });
    expect(toStockCountSessionInput({ locationId: 'l1', notes: 'Q1', productIds: ['p1'] })).toEqual(
      {
        locationId: 'l1',
        notes: 'Q1',
        productIds: ['p1'],
      },
    );
    expect(issues(stockCountSessionFormSchema.safeParse(EMPTY_STOCK_COUNT_SESSION))).toEqual({
      locationId: 'Location is required',
    });
  });
});

describe('stock allocation policy form', () => {
  it('round-trips the saved policy into the same body', () => {
    const values = stockAllocationPolicyToFormValues({
      id: 'x',
      companyId: 'c',
      strategy: 2,
      allowPartial: false,
      prioritizeSameBranch: true,
      maxSourceLocations: 4,
      active: false,
      createdBy: 'u',
    });
    expect(toStockAllocationPolicyInput(stockAllocationPolicyFormSchema.parse(values))).toEqual({
      strategy: 2,
      allowPartial: false,
      prioritizeSameBranch: true,
      maxSourceLocations: 4,
      active: false,
    });
    expect(toStockAllocationPolicyInput(DEFAULT_STOCK_ALLOCATION_POLICY).maxSourceLocations).toBe(
      3,
    );
    expect(
      issues(
        stockAllocationPolicyFormSchema.safeParse({
          ...DEFAULT_STOCK_ALLOCATION_POLICY,
          maxSourceLocations: 11,
        }),
      ),
    ).toEqual({ maxSourceLocations: 'Must be at most 10' });
  });
});
