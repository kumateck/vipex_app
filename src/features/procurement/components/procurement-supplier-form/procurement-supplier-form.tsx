import { FormProvider } from 'react-hook-form';
import { FormPage, FormSection } from '@/shared/layout';
import {
  FormActions,
  FormErrorBanner,
  FormFields,
  FormFieldsSkeleton,
  UnsavedChangesPrompt,
} from '@/shared/forms';
import { useSupplierForm } from '../../hooks/use-supplier-form';
import { SUPPLIER_FIELDS } from '../../utils/supplier-form';

/** Create and edit supplier page, built from the shared form builder. */
export function ProcurementSupplierForm({ mode }: { mode: 'create' | 'edit' }) {
  const supplier = useSupplierForm(mode);
  const { form } = supplier;
  const isSubmitting = form.formState.isSubmitting;
  return (
    <FormProvider {...form}>
      <FormPage
        title={supplier.isEdit ? 'Edit supplier' : 'Create supplier'}
        description="Supplier contact details used on demands, quotes and purchase orders."
        back={{ to: '/procurement/suppliers', label: 'Suppliers' }}
        onSubmit={supplier.onSubmit}
        error={supplier.loadError}
        onRetry={supplier.retry}
        footerActions={
          <FormActions
            mode={mode}
            isSubmitting={isSubmitting}
            onCancel={supplier.backToList}
            submitLabel={supplier.isEdit ? 'Save changes' : 'Save supplier'}
          />
        }
      >
        <FormErrorBanner message={supplier.serverError} onDismiss={supplier.clearServerError} />
        <FormSection title="Supplier details">
          {supplier.isLoading ? (
            <FormFieldsSkeleton />
          ) : (
            <FormFields fields={SUPPLIER_FIELDS} mode={mode} disabled={isSubmitting} />
          )}
        </FormSection>
      </FormPage>
      <UnsavedChangesPrompt control={form.control} />
    </FormProvider>
  );
}
