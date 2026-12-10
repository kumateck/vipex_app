import { useParams } from 'react-router-dom';
import { useGetInventoryLocationQuery } from '../api/inventory-locations.api';
import { InventoryLocationForm } from '../components/inventory-location-form';
import { useUpdateInventoryLocationAction } from '../hooks/use-inventory-location-actions';

export function InventoryLocationsEditPage() {
  const { id } = useParams<{ id: string }>();
  const {
    data: location,
    isLoading,
    error,
    refetch,
  } = useGetInventoryLocationQuery(id ?? '', {
    skip: !id,
  });
  const { onSubmit, isSubmitting } = useUpdateInventoryLocationAction(id ?? '');

  return (
    <InventoryLocationForm
      mode="edit"
      initialData={location}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
      title="Edit inventory location"
      submitButtonText="Save changes"
      loading={Boolean(id) && (isLoading || (!location && !error))}
      error={!id ? 'Invalid inventory location id' : error}
      onRetry={id ? () => void refetch() : undefined}
    />
  );
}
