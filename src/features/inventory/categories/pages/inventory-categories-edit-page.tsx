import { useParams } from 'react-router-dom';
import { useGetInventoryCategoryQuery } from '../api/inventory-categories.api';
import { InventoryCategoryForm } from '../components/inventory-category-form';
import { useUpdateInventoryCategoryAction } from '../hooks/use-inventory-category-actions';

export function InventoryCategoriesEditPage() {
  const { id } = useParams<{ id: string }>();
  const {
    data: category,
    isLoading,
    error,
    refetch,
  } = useGetInventoryCategoryQuery(id ?? '', {
    skip: !id,
  });
  const { onSubmit, isSubmitting } = useUpdateInventoryCategoryAction(id ?? '');

  return (
    <InventoryCategoryForm
      mode="edit"
      initialData={category}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
      title="Edit product category"
      submitButtonText="Save changes"
      loading={Boolean(id) && (isLoading || (!category && !error))}
      error={!id ? 'Invalid product category id' : error}
      onRetry={id ? () => void refetch() : undefined}
    />
  );
}
