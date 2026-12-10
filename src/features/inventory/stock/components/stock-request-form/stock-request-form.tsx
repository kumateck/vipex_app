import { FormProvider } from 'react-hook-form';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from '../../../shared';
import { STOCK_REQUESTS_PATH, useStockRequestForm } from '../../hooks/use-stock-request-form';
import { STOCK_REQUEST_FOOTER_FIELDS } from '../../utils/stock-request-form';
import { StockRequestLinesTable } from './stock-request-lines-table';

const BACK = { to: STOCK_REQUESTS_PATH, label: 'Back to stock requests' };

/** Create stock request page: header and footer on the form builder, lines in their own table. */
export function StockRequestForm() {
  const request = useStockRequestForm();
  const { form, lines, lookups } = request;
  const isSubmitting = form.formState.isSubmitting;
  return (
    <FormProvider {...form}>
      <InventoryFormPage
        title="Create stock request"
        back={BACK}
        onSubmit={request.onSubmit}
        submitLabel="Create stock request"
        submittingLabel="Saving..."
        isSubmitting={isSubmitting}
        width="wide"
      >
        <FormErrorBanner message={request.serverError} onDismiss={request.clearServerError} />
        <FormSection title="Request" columns={1}>
          <FormFields fields={request.headerFields} columns={3} disabled={isSubmitting} />
          <StockRequestLinesTable
            control={form.control}
            errors={form.formState.errors}
            fields={lines.fields}
            lineValues={form.watch('lines')}
            products={lookups.products}
            productById={lookups.productById}
            isLoadingProducts={lookups.productsLoading}
            append={lines.append}
            remove={lines.remove}
          />
          <FormFields fields={STOCK_REQUEST_FOOTER_FIELDS} columns={1} disabled={isSubmitting} />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
