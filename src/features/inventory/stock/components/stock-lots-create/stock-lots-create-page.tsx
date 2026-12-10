import { FormProvider } from 'react-hook-form';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import { STOCK_LOTS_PATH, useStockLotForm } from '../../hooks/use-stock-lot-form';

const BACK = { to: STOCK_LOTS_PATH, label: 'Back to lots' };

/** Create stock lot page, built from the shared form builder. */
export function StockLotsCreatePage() {
  const lot = useStockLotForm();
  const isSubmitting = lot.form.formState.isSubmitting;
  return (
    <FormProvider {...lot.form}>
      <InventoryFormPage
        title="Create Stock Lot"
        back={BACK}
        onSubmit={lot.onSubmit}
        submitLabel="Save lot"
        submittingLabel="Saving..."
        isSubmitting={isSubmitting}
      >
        <FormErrorBanner message={lot.serverError} onDismiss={lot.clearServerError} />
        <FormSection title="Lot" columns={1}>
          <FormFields fields={lot.fields} mode="create" columns={2} disabled={isSubmitting} />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
