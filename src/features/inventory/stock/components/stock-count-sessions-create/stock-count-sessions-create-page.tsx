import { useMemo } from 'react';
import { FormProvider } from 'react-hook-form';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import {
  STOCK_COUNT_SESSIONS_PATH,
  useStockCountSessionForm,
} from '../../hooks/use-stock-count-session-form';
import { stockCountSessionFields } from '../../utils/stock-count-session-form';
import { ProductScopeSelect } from './product-scope-select';

const BACK = { to: STOCK_COUNT_SESSIONS_PATH, label: 'Back to sessions' };

/** Create stock count session page, built from the shared form builder. */
export function StockCountSessionsCreatePage() {
  const session = useStockCountSessionForm();
  const isSubmitting = session.form.formState.isSubmitting;
  const { companyId, products, productsLoading, locationOptions, locationsLoading } = session;
  const fields = useMemo(
    () =>
      stockCountSessionFields(locationOptions, locationsLoading, {
        type: 'custom',
        name: 'productIds',
        label: 'Scope Products (Optional)',
        description:
          'Leave empty to generate lines for all products currently stocked at this location.',
        render: ({ value, onChange, disabled }) => (
          <ProductScopeSelect
            products={products}
            loading={productsLoading}
            disabled={disabled || !companyId}
            value={value}
            onChange={onChange}
          />
        ),
      }),
    [companyId, locationOptions, locationsLoading, products, productsLoading],
  );
  return (
    <FormProvider {...session.form}>
      <InventoryFormPage
        title="Create Stock Count Session"
        back={BACK}
        onSubmit={session.onSubmit}
        submitLabel="Create Session"
        submittingLabel="Creating..."
        isSubmitting={isSubmitting}
      >
        <FormErrorBanner message={session.serverError} onDismiss={session.clearServerError} />
        <FormSection title="Session" columns={1}>
          <FormFields fields={fields} mode="create" columns={1} disabled={isSubmitting} />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
