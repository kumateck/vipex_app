import { FormProvider } from 'react-hook-form';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import { STOCK_MOVEMENTS_PATH, useStockMovementForm } from '../../hooks/use-stock-movement-form';

const BACK = { to: STOCK_MOVEMENTS_PATH, label: 'Back to stock movements' };

/** Create stock movement page, built from the shared form builder. */
export function StockMovementForm() {
  const movement = useStockMovementForm();
  const isSubmitting = movement.form.formState.isSubmitting;
  return (
    <FormProvider {...movement.form}>
      <InventoryFormPage
        title="Create stock movement"
        back={BACK}
        onSubmit={movement.onSubmit}
        submitLabel="Create stock movement"
        submittingLabel="Creating..."
        isSubmitting={isSubmitting}
      >
        <FormErrorBanner message={movement.serverError} onDismiss={movement.clearServerError} />
        <FormSection title="Movement" columns={1}>
          <FormFields fields={movement.fields} mode="create" columns={1} disabled={isSubmitting} />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
