import { useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useEntityForm } from '@/shared/forms';
import { useInventoryFormSubmit } from '../../shared';
import {
  useCreateInventoryCategoryMutation,
  useGetInventoryCategoryQuery,
  useUpdateInventoryCategoryMutation,
} from '../api/inventory-categories.api';
import {
  inventoryCategoryFormSchema,
  type InventoryCategoryFormValues,
} from '../schemas/inventory-category-form.schema';
import {
  EMPTY_INVENTORY_CATEGORY,
  INVENTORY_CATEGORY_FIELD_NAMES,
  inventoryCategoryToFormValues,
  toInventoryCategoryMutationInput,
} from '../utils/inventory-category-form';

export const INVENTORY_CATEGORIES_PATH = '/inventory/categories';

/** Create or edit a product category: loads the record, validates, saves, returns to the list. */
export function useInventoryCategoryForm(mode: 'create' | 'edit') {
  const { id = '' } = useParams<{ id: string }>();
  const isEdit = mode === 'edit';
  const query = useGetInventoryCategoryQuery(id, { skip: !isEdit || !id });
  const values = useMemo(
    () => (isEdit && query.data ? inventoryCategoryToFormValues(query.data) : undefined),
    [isEdit, query.data],
  );
  const form = useEntityForm({
    schema: inventoryCategoryFormSchema,
    defaultValues: EMPTY_INVENTORY_CATEGORY,
    values,
  });
  const [createCategory] = useCreateInventoryCategoryMutation();
  const [updateCategory] = useUpdateInventoryCategoryMutation();

  const save = useCallback(
    (formValues: InventoryCategoryFormValues) => {
      const body = toInventoryCategoryMutationInput(formValues);
      return isEdit ? updateCategory({ id, body }).unwrap() : createCategory(body).unwrap();
    },
    [createCategory, id, isEdit, updateCategory],
  );

  const submit = useInventoryFormSubmit(form, {
    fieldNames: INVENTORY_CATEGORY_FIELD_NAMES,
    save,
    successMessage: isEdit
      ? 'Product category updated successfully'
      : 'Product category created successfully',
    redirectTo: INVENTORY_CATEGORIES_PATH,
  });

  return {
    form,
    ...submit,
    isEdit,
    loading: isEdit && Boolean(id) && (query.isLoading || (!query.data && !query.error)),
    loadError: isEdit ? (!id ? 'Invalid product category id' : query.error) : undefined,
    retry: isEdit && id ? () => void query.refetch() : undefined,
  };
}
