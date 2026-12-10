import { useParams } from 'react-router-dom';
import { useGetInventoryProductQuery } from '../api/inventory-products.api';
import { InventoryProductForm } from '../components/inventory-product-form';
import { useUpdateInventoryProductAction } from '../hooks/use-inventory-product-actions';

export function InventoryProductsEditPage() {
  const { id } = useParams<{ id: string }>();
  const {
    data: product,
    isLoading,
    error,
    refetch,
  } = useGetInventoryProductQuery(id ?? '', {
    skip: !id,
  });
  const { onSubmit, isSubmitting } = useUpdateInventoryProductAction(id ?? '');

  return (
    <InventoryProductForm
      mode="edit"
      initialData={product}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
      title="Edit inventory product"
      submitButtonText="Save changes"
      loading={Boolean(id) && (isLoading || (!product && !error))}
      error={!id ? 'Invalid inventory product id' : error}
      onRetry={id ? () => void refetch() : undefined}
    />
  );
}
