import { FormProvider } from 'react-hook-form';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import {
  STOCK_ADJUSTMENTS_PATH,
  useStockAdjustmentForm,
} from '../../hooks/use-stock-adjustment-form';

const BACK = { to: STOCK_ADJUSTMENTS_PATH, label: 'Back to stock adjustments' };

/** Create stock adjustment page, built from the shared form builder. */
export function StockAdjustmentForm() {
  const adjustment = useStockAdjustmentForm();
  const isSubmitting = adjustment.form.formState.isSubmitting;
  return (
    <FormProvider {...adjustment.form}>
      <InventoryFormPage
        title="Create stock adjustment"
        back={BACK}
        onSubmit={adjustment.onSubmit}
        submitLabel="Create stock adjustment"
        submittingLabel="Creating..."
        isSubmitting={isSubmitting}
      >
        <FormErrorBanner message={adjustment.serverError} onDismiss={adjustment.clearServerError} />
        <FormSection title="Adjustment" columns={1}>
          <FormFields
            fields={adjustment.fields}
            mode="create"
            columns={1}
            disabled={isSubmitting}
          />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
