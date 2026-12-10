import { FormProvider } from 'react-hook-form';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import {
  INVENTORY_LOCATIONS_PATH,
  useInventoryLocationForm,
} from '../../hooks/use-inventory-location-form';

const BACK = { to: INVENTORY_LOCATIONS_PATH, label: 'Back to locations' };

/** Create and edit inventory location page, built from the shared form builder. */
export function InventoryLocationForm({ mode }: { mode: 'create' | 'edit' }) {
  const location = useInventoryLocationForm(mode);
  const isSubmitting = location.form.formState.isSubmitting;
  return (
    <FormProvider {...location.form}>
      <InventoryFormPage
        title={location.isEdit ? 'Edit inventory location' : 'Create inventory location'}
        back={BACK}
        onSubmit={location.onSubmit}
        submitLabel={location.isEdit ? 'Save changes' : 'Create inventory location'}
        submittingLabel={location.isEdit ? 'Saving...' : 'Creating...'}
        isSubmitting={isSubmitting}
        loading={location.loading}
        error={location.loadError}
        onRetry={location.retry}
      >
        <FormErrorBanner message={location.serverError} onDismiss={location.clearServerError} />
        <FormSection title="Location" columns={1}>
          <FormFields fields={location.fields} mode={mode} columns={1} disabled={isSubmitting} />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
