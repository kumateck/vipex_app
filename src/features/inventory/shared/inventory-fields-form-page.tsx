import type { FormEventHandler } from 'react';
import { FormProvider, type FieldValues, type UseFormReturn } from 'react-hook-form';
import { FormErrorBanner, FormFields, type FormFieldConfig } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { InventoryFormPage } from './inventory-form-page';

interface InventoryFieldsFormPageProps<TValues extends FieldValues> {
  form: UseFormReturn<TValues, unknown, FieldValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  serverError: string | null;
  clearServerError: () => void;
  fields: readonly FormFieldConfig<TValues>[];
  title: string;
  back: { to: string; label: string };
  submitLabel: string;
  submittingLabel?: string;
  sectionTitle: string;
}

/** A one-section inventory form page: fields, error banner and the fixed Cancel/Save bar. */
export function InventoryFieldsFormPage<TValues extends FieldValues>({
  form,
  onSubmit,
  serverError,
  clearServerError,
  fields,
  sectionTitle,
  ...page
}: InventoryFieldsFormPageProps<TValues>) {
  const isSubmitting = form.formState.isSubmitting;
  return (
    <FormProvider {...form}>
      <InventoryFormPage {...page} onSubmit={onSubmit} isSubmitting={isSubmitting}>
        <FormErrorBanner message={serverError} onDismiss={clearServerError} />
        <FormSection title={sectionTitle} columns={1}>
          <FormFields fields={fields} mode="create" columns={1} disabled={isSubmitting} />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}
