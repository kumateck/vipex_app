import { FormProvider } from 'react-hook-form';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import {
  STOCK_MAINTENANCE_PATH,
  useStockMaintenanceForm,
} from '../../hooks/use-stock-maintenance-form';

const BACK = { to: STOCK_MAINTENANCE_PATH, label: 'Back to stock maintenance' };

/** Create stock maintenance record page, built from the shared form builder. */
export function StockMaintenanceForm() {
  const maintenance = useStockMaintenanceForm();
  const isSubmitting = maintenance.form.formState.isSubmitting;
  return (
    <FormProvider {...maintenance.form}>
      <InventoryFormPage
        title="Create Stock Maintenance Record"
        back={BACK}
        onSubmit={maintenance.onSubmit}
        submitLabel="Create"
        submittingLabel="Saving..."
        isSubmitting={isSubmitting}
      >
        <FormErrorBanner
          message={maintenance.serverError}
          onDismiss={maintenance.clearServerError}
        />
        <FormSection title="Record" columns={1}>
          <FormFields
            fields={maintenance.fields}
            mode="create"
            columns={1}
            disabled={isSubmitting}
          />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
