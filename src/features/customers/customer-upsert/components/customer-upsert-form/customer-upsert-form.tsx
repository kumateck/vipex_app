import { FormProvider } from 'react-hook-form';
import {
  FormActions,
  FormErrorBanner,
  FormFields,
  FormFieldsSkeleton,
  UnsavedChangesPrompt,
} from '@/shared/forms';
import { FormPage, FormSection } from '@/shared/layout';
import { useCustomerUpsertForm } from '../../hooks';
import { CONTACT_FIELDS, CREDIT_FIELDS } from '../../utils/customer-upsert-form';

/** Create and edit customer page, built from the shared form builder. */
export function CustomerUpsertForm() {
  const customer = useCustomerUpsertForm();
  const { form, isEdit } = customer;
  const mode = isEdit ? 'edit' : 'create';
  const isSubmitting = form.formState.isSubmitting;
  return (
    <FormProvider {...form}>
      <FormPage
        title={isEdit ? 'Edit Customer' : 'Create Customer'}
        description="Contact details and credit terms used on bookings and wallet credit."
        back={{ to: '/customers', label: 'Customers' }}
        onSubmit={customer.onSubmit}
        error={customer.loadError}
        onRetry={customer.retry}
        footerActions={
          <FormActions
            mode={mode}
            isSubmitting={isSubmitting}
            onCancel={customer.cancel}
            submitLabel={isEdit ? 'Save Changes' : 'Create Customer'}
          />
        }
      >
        <FormErrorBanner message={customer.serverError} onDismiss={customer.clearServerError} />
        <FormSection title="Contact">
          {customer.isLoading ? (
            <FormFieldsSkeleton />
          ) : (
            <FormFields fields={CONTACT_FIELDS} mode={mode} disabled={isSubmitting} />
          )}
        </FormSection>
        <FormSection title="Type and credit">
          {customer.isLoading ? (
            <FormFieldsSkeleton />
          ) : (
            <FormFields fields={CREDIT_FIELDS} mode={mode} disabled={isSubmitting} />
          )}
        </FormSection>
      </FormPage>
      <UnsavedChangesPrompt control={form.control} />
    </FormProvider>
  );
}
