import { z } from 'zod';
import { InventoryLocationType } from '@/db/schemas/enums';
import { normalizeOptionalFields } from '@/lib/optional-fields';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';
import {
  createInventoryLocationSchema,
  editInventoryLocationSchema,
} from '../schemas/inventory-location-form.schema';
import type {
  InventoryLocation,
  InventoryLocationMutationInput,
} from '../types/inventory-location.types';

/** Location types as strings for the select; the request still sends the number. */
const locationType = z.string().refine((value) => /^[0-2]$/.test(value), 'Select a location type');

const createFormSchema = createInventoryLocationSchema.extend({ locationType });
const editFormSchema = editInventoryLocationSchema.extend({ branchId: z.string(), locationType });

export function inventoryLocationFormSchema(mode: 'create' | 'edit') {
  return mode === 'create' ? createFormSchema : editFormSchema;
}

export type InventoryLocationFormValues = z.input<typeof createFormSchema>;

/** "No parent" option; Radix selects cannot hold an empty value. */
export const NO_PARENT_VALUE = '__none__';

export const INVENTORY_LOCATION_TYPE_OPTIONS: SelectOption[] = [
  { value: String(InventoryLocationType.MAIN_STORE), label: 'Main Store' },
  { value: String(InventoryLocationType.BRANCH_STORE), label: 'Branch Store' },
  { value: String(InventoryLocationType.CONSUMPTION_LOCATION), label: 'Consumption Location' },
];

export const EMPTY_INVENTORY_LOCATION: InventoryLocationFormValues = {
  name: '',
  branchId: '',
  locationType: String(InventoryLocationType.MAIN_STORE),
  parentLocationId: '',
  description: '',
};

interface LocationFieldOptions {
  mode: 'create' | 'edit';
  branchOptions: SelectOption[];
  branchesLoading: boolean;
  parentOptions: SelectOption[];
  parentsLoading: boolean;
}

export function inventoryLocationFields({
  mode,
  branchOptions,
  branchesLoading,
  parentOptions,
  parentsLoading,
}: LocationFieldOptions): FormFieldConfig<InventoryLocationFormValues>[] {
  const fields: FormFieldConfig<InventoryLocationFormValues>[] = [
    { type: 'text', name: 'name', label: 'Name', placeholder: 'Location name', required: true },
  ];
  if (mode === 'create') {
    fields.push({
      type: 'select',
      name: 'branchId',
      label: 'Branch',
      placeholder: 'Select branch',
      options: branchOptions,
      loading: branchesLoading,
      searchable: true,
      required: true,
    });
  }
  fields.push(
    {
      type: 'select',
      name: 'locationType',
      label: 'Location Type',
      placeholder: 'Select location type',
      options: INVENTORY_LOCATION_TYPE_OPTIONS,
      required: true,
    },
    {
      type: 'select',
      name: 'parentLocationId',
      label: 'Parent Location (Optional)',
      placeholder: 'Select parent location',
      options: [{ value: NO_PARENT_VALUE, label: 'No parent' }, ...parentOptions],
      loading: parentsLoading,
      searchable: true,
    },
    { type: 'text', name: 'description', label: 'Description', placeholder: 'Optional' },
  );
  return fields;
}

export const INVENTORY_LOCATION_FIELD_NAMES = [
  'name',
  'branchId',
  'locationType',
  'parentLocationId',
  'description',
] as const;

export function inventoryLocationToFormValues(
  location: Partial<InventoryLocation>,
): InventoryLocationFormValues {
  return {
    name: location.name ?? '',
    branchId: '',
    locationType: String(location.locationType ?? InventoryLocationType.MAIN_STORE),
    parentLocationId: location.parentLocationId ?? '',
    description: location.description ?? '',
  };
}

/** Same mutation input as before the form builder: blanks become `undefined`. */
export function toInventoryLocationMutationInput(
  mode: 'create' | 'edit',
  values: InventoryLocationFormValues,
): InventoryLocationMutationInput {
  const withParent =
    values.parentLocationId === NO_PARENT_VALUE ? { ...values, parentLocationId: '' } : values;
  const normalized = normalizeOptionalFields(withParent, [
    'branchId',
    'parentLocationId',
    'description',
  ] as const);
  const parentLocationId = normalized.parentLocationId ? normalized.parentLocationId : undefined;
  if (mode === 'create') {
    return {
      name: normalized.name,
      branchId: normalized.branchId as string,
      locationType: Number(values.locationType),
      parentLocationId,
      description: normalized.description,
    };
  }
  return {
    name: normalized.name,
    locationType: Number(values.locationType),
    parentLocationId,
    description: normalized.description,
  };
}
