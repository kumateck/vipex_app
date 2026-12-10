import { useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useEntityForm } from '@/shared/forms';
import { useAuthStore } from '@/stores/auth-store';
import { useInventoryFormSubmit } from '../../shared';
import {
  useCreateInventoryProductMutation,
  useGetInventoryProductQuery,
  useListInventoryProductCategoryOptionsQuery,
  useUpdateInventoryProductMutation,
} from '../api/inventory-products.api';
import {
  EMPTY_INVENTORY_PRODUCT,
  INVENTORY_PRODUCT_FIELD_NAMES,
  inventoryProductFormSchema,
  inventoryProductMainFields,
  inventoryProductToFormValues,
  toInventoryProductMutationInput,
  type InventoryProductFormOutput,
} from '../utils/inventory-product-form';

export const INVENTORY_PRODUCTS_PATH = '/inventory/products';

/** Create or edit an inventory product, including its unit conversions. */
export function useInventoryProductForm(mode: 'create' | 'edit') {
  const { id = '' } = useParams<{ id: string }>();
  const isEdit = mode === 'edit';
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const query = useGetInventoryProductQuery(id, { skip: !isEdit || !id });
  const values = useMemo(
    () => (isEdit && query.data ? inventoryProductToFormValues(query.data) : undefined),
    [isEdit, query.data],
  );
  const form = useEntityForm({
    schema: inventoryProductFormSchema(mode),
    defaultValues: EMPTY_INVENTORY_PRODUCT,
    values,
  });
  const categories = useListInventoryProductCategoryOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const mainFields = useMemo(
    () =>
      inventoryProductMainFields(
        mode,
        (categories.data ?? []).map((category) => ({ value: category.id, label: category.name })),
        categories.isLoading,
      ),
    [categories.data, categories.isLoading, mode],
  );

  const [createProduct] = useCreateInventoryProductMutation();
  const [updateProduct] = useUpdateInventoryProductMutation();
  const save = useCallback(
    (formValues: InventoryProductFormOutput) => {
      const body = toInventoryProductMutationInput(mode, formValues);
      return isEdit ? updateProduct({ id, body }).unwrap() : createProduct(body).unwrap();
    },
    [createProduct, id, isEdit, mode, updateProduct],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: INVENTORY_PRODUCT_FIELD_NAMES,
    save,
    successMessage: isEdit
      ? 'Inventory product updated successfully'
      : 'Inventory product created successfully',
    redirectTo: INVENTORY_PRODUCTS_PATH,
  });

  return {
    form,
    mainFields,
    ...submit,
    isEdit,
    loading: isEdit && Boolean(id) && (query.isLoading || (!query.data && !query.error)),
    loadError: isEdit ? (!id ? 'Invalid inventory product id' : query.error) : undefined,
    retry: isEdit && id ? () => void query.refetch() : undefined,
  };
}
