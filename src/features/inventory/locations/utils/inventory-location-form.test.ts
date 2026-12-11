import { describe, expect, it } from 'bun:test';
import {
  EMPTY_INVENTORY_LOCATION,
  NO_PARENT_VALUE,
  inventoryLocationFields,
  inventoryLocationFormSchema,
  inventoryLocationToFormValues,
  toInventoryLocationMutationInput,
} from './inventory-location-form';

const issues = (mode: 'create' | 'edit', input: unknown) =>
  Object.fromEntries(
    (inventoryLocationFormSchema(mode).safeParse(input).error?.issues ?? []).map((issue) => [
      issue.path.join('.'),
      issue.message,
    ]),
  );

describe('inventory location form', () => {
  it('builds the create body as before (number type, blanks undefined)', () => {
    const values = inventoryLocationFormSchema('create').parse({
      ...EMPTY_INVENTORY_LOCATION,
      name: 'Main',
      branchId: 'b1',
      locationType: '1',
      parentLocationId: NO_PARENT_VALUE,
      description: ' ',
    });
    expect(toInventoryLocationMutationInput('create', values)).toEqual({
      name: 'Main',
      branchId: 'b1',
      locationType: 1,
      parentLocationId: undefined,
      description: undefined,
    });
  });

  it('builds the edit body without the branch', () => {
    const values = inventoryLocationFormSchema('edit').parse({
      ...EMPTY_INVENTORY_LOCATION,
      name: 'Shelf',
      locationType: '2',
      parentLocationId: 'p1',
      description: 'Back room',
    });
    expect(toInventoryLocationMutationInput('edit', values)).toEqual({
      name: 'Shelf',
      locationType: 2,
      parentLocationId: 'p1',
      description: 'Back room',
    });
  });

  it('requires name and branch on create, only name on edit', () => {
    expect(issues('create', EMPTY_INVENTORY_LOCATION)).toEqual({
      name: 'Required',
      branchId: 'Required',
    });
    expect(issues('edit', EMPTY_INVENTORY_LOCATION)).toEqual({ name: 'Required' });
  });

  it('shows the branch field only on create and prefills edit', () => {
    const names = (mode: 'create' | 'edit') =>
      inventoryLocationFields({
        mode,
        branchOptions: [],
        branchesLoading: false,
        parentOptions: [],
        parentsLoading: false,
      }).map((field) => field.name);
    expect(names('create')).toContain('branchId');
    expect(names('edit')).not.toContain('branchId');
    expect(
      inventoryLocationToFormValues({ name: 'A', locationType: 2, parentLocationId: null }),
    ).toEqual({ ...EMPTY_INVENTORY_LOCATION, name: 'A', locationType: '2' });
  });
});
