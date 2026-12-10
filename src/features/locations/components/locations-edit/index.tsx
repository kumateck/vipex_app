import { LocationReceivingOffices } from '../location-receiving-offices';
import { useNavigate, useParams } from 'react-router-dom';
import { useGetLocationQuery } from '../../api/locations.api';
import { LocationForm } from '../location-form';
import { LocationFormSkeleton } from '../location-form-skeleton';
import { LocationLoadError } from '../location-load-error';
import { useUpdateLocationAction } from '../../hooks/use-location-actions';
import { getLocationErrorMessage } from '../../utils/location-error';

export function LocationsEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const handleBack = () => navigate('/locations');
  const {
    data: location,
    isLoading,
    isError,
    error,
  } = useGetLocationQuery(id ?? '', { skip: !id });
  const { onSubmit, isSubmitting } = useUpdateLocationAction(id ?? '');

  if (isError) {
    return (
      <div className="max-w-full">
        <div className="pb-6">
          <div className="w-full p-4">
            <LocationLoadError
              message={getLocationErrorMessage(error, 'Failed to load location')}
              onBack={handleBack}
            />
          </div>
        </div>
      </div>
    );
  }

  if (!id) {
    return (
      <div className="max-w-full">
        <div className="pb-6">
          <div className="w-full p-4">
            <LocationLoadError message="Invalid location id" onBack={handleBack} />
          </div>
        </div>
      </div>
    );
  }

  if (isLoading || !location) {
    return (
      <div className="max-w-full">
        <div className="pb-6">
          <div className="w-full p-4">
            <LocationFormSkeleton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-full">
      <div className="pb-6">
        <div className="w-full p-4">
          <LocationForm
            mode="edit"
            initialData={location}
            onSubmit={onSubmit}
            isSubmitting={isSubmitting}
            title="Edit location"
            submitButtonText="Save changes"
          />
          {location.canReceive ? <LocationReceivingOffices locationId={id} /> : null}
        </div>
      </div>
    </div>
  );
}
