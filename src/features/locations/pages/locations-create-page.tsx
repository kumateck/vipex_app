import { LocationForm } from '../components/location-form';
import { useCreateLocationAction } from '../hooks/use-location-actions';

export function LocationsCreatePage() {
  const { onSubmit, isSubmitting } = useCreateLocationAction();

  return (
    <div className="max-w-full">
      <div className="pb-6">
        <div className="w-full p-4">
          <LocationForm
            mode="create"
            onSubmit={onSubmit}
            isSubmitting={isSubmitting}
            title="Create location"
            submitButtonText="Create location"
          />
        </div>
      </div>
    </div>
  );
}
