import { describe, expect, it } from 'bun:test';
import {
  DEFAULT_INVENTORY_APPROVAL_POLICY,
  inventoryApprovalPolicyFormSchema,
  toInventoryApprovalPolicyInput,
} from './inventory-approval-policy-form';
import {
  EMPTY_INVENTORY_CORRECTION,
  inventoryCorrectionFormSchema,
  toInventoryCorrectionInput,
} from './inventory-correction-form';
import {
  DEFAULT_INVENTORY_TASK,
  EMPTY_TASK_SCAN,
  inventoryTaskFormSchema,
  inventoryTaskScanSchema,
  toInventoryTaskInput,
} from './inventory-task-form';
import {
  DEFAULT_REPLENISHMENT_PROPOSAL,
  replenishmentProposalFormSchema,
  toReplenishmentProposalInput,
} from './replenishment-proposal-form';

const issues = (result: { error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  );

describe('inventory admin forms', () => {
  it('correction: same body, blank notes left out, three required fields', () => {
    const values = inventoryCorrectionFormSchema.parse({
      productId: 'p1',
      locationId: 'l1',
      quantityChange: '-2',
      notes: '',
    });
    expect(toInventoryCorrectionInput(values)).toEqual({
      productId: 'p1',
      locationId: 'l1',
      quantityChange: '-2',
      notes: undefined,
    });
    expect(issues(inventoryCorrectionFormSchema.safeParse(EMPTY_INVENTORY_CORRECTION))).toEqual({
      productId: 'Required',
      locationId: 'Required',
      quantityChange: 'Required',
    });
  });

  it('approval policy: numbers, blank maximum as null, always active', () => {
    expect(toInventoryApprovalPolicyInput(DEFAULT_INVENTORY_APPROVAL_POLICY)).toEqual({
      entityType: 1,
      minAmount: 0,
      maxAmount: null,
      slaHours: 24,
      active: true,
    });
    expect(
      toInventoryApprovalPolicyInput({ ...DEFAULT_INVENTORY_APPROVAL_POLICY, maxAmount: '500' })
        .maxAmount,
    ).toBe(500);
    expect(
      issues(
        inventoryApprovalPolicyFormSchema.safeParse({
          ...DEFAULT_INVENTORY_APPROVAL_POLICY,
          slaHours: '',
        }),
      ),
    ).toEqual({ slaHours: 'Required' });
  });

  it('task: blank ids as null and the task type required', () => {
    expect(toInventoryTaskInput(DEFAULT_INVENTORY_TASK)).toEqual({
      taskType: 1,
      productId: null,
      fromLocationId: null,
      toLocationId: null,
      plannedQuantity: '1',
      notes: undefined,
    });
    expect(
      issues(inventoryTaskFormSchema.safeParse({ ...DEFAULT_INVENTORY_TASK, taskType: '' })),
    ).toEqual({
      taskType: 'Required',
    });
    expect(issues(inventoryTaskScanSchema.safeParse(EMPTY_TASK_SCAN))).toEqual({
      scanCode: 'Required',
    });
  });

  it('replenishment proposal: blank scope as null, day counts as numbers', () => {
    expect(toReplenishmentProposalInput(DEFAULT_REPLENISHMENT_PROPOSAL)).toEqual({
      scopeLocationId: null,
      leadTimeDays: 7,
      coverageDays: 14,
      notes: undefined,
    });
    expect(
      issues(
        replenishmentProposalFormSchema.safeParse({
          ...DEFAULT_REPLENISHMENT_PROPOSAL,
          leadTimeDays: '',
        }),
      ),
    ).toEqual({ leadTimeDays: 'Required' });
  });
});
