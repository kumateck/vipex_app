import type { FormFieldConfig } from '@/shared/forms';
import type { InventoryCategoryFormValues } from '../schemas/inventory-category-form.schema';
import type {
  InventoryCategory,
  InventoryCategoryMutationInput,
} from '../types/inventory-category.types';

export const EMPTY_INVENTORY_CATEGORY: InventoryCategoryFormValues = { name: '', description: '' };

export const INVENTORY_CATEGORY_FIELDS: FormFieldConfig<InventoryCategoryFormValues>[] = [
  {
    type: 'text',
    name: 'name',
    label: 'Name',
    placeholder: 'Product category name',
    required: true,
  },
  { type: 'text', name: 'description', label: 'Description', placeholder: 'Optional' },
];

export const INVENTORY_CATEGORY_FIELD_NAMES = INVENTORY_CATEGORY_FIELDS.map((field) => field.name);

export function inventoryCategoryToFormValues(
  category: Partial<InventoryCategory>,
): InventoryCategoryFormValues {
  return { name: category.name ?? '', description: category.description ?? '' };
}

/** The mutation input is the validated form values, as before the form builder. */
export function toInventoryCategoryMutationInput(
  values: InventoryCategoryFormValues,
): InventoryCategoryMutationInput {
  return values;
}
