import { FormProvider } from 'react-hook-form';
import { FormPage, FormSection } from '@/shared/layout';
import { FormActions, FormErrorBanner, FormFields, UnsavedChangesPrompt } from '@/shared/forms';
import { useSupplierQuoteForm } from '../../hooks/use-supplier-quote-form';

export function ProcurementSupplierQuotesCreatePage() {
  const quote = useSupplierQuoteForm();
  const { form } = quote;
  const isSubmitting = form.formState.isSubmitting;
  return (
    <FormProvider {...form}>
      <FormPage
        title="Create supplier quote"
        description="Record a supplier's price for an approved demand so it can be compared and accepted."
        back={{ to: '/procurement/supplier-quotes', label: 'Supplier quotes' }}
        onSubmit={quote.onSubmit}
        footerActions={
          <FormActions
            mode="create"
            isSubmitting={isSubmitting}
            onCancel={quote.backToList}
            submitLabel="Create quote"
          />
        }
      >
        <FormErrorBanner message={quote.serverError} onDismiss={quote.clearServerError} />
        <FormSection title="Quote">
          <FormFields fields={quote.fields} mode="create" disabled={isSubmitting} />
        </FormSection>
      </FormPage>
      <UnsavedChangesPrompt control={form.control} />
    </FormProvider>
  );
}
