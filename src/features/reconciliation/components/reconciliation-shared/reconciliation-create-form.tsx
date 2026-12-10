import { FormProvider, type FieldValues, type UseFormReturn } from 'react-hook-form';
import type { FormEventHandler } from 'react';
import {
  FormActions,
  FormErrorBanner,
  FormFields,
  UnsavedChangesPrompt,
  type FormFieldConfig,
} from '@/shared/forms';
import { FormPage, FormSection } from '@/shared/layout';

/** The shared create page for reconciliation sessions and bank settlements. */
export function ReconciliationCreateForm<T extends FieldValues>(props: {
  title: string;
  description: string;
  back: { to: string; label: string };
  section: string;
  submitLabel: string;
  page: {
    form: UseFormReturn<T, unknown, unknown>;
    fields: FormFieldConfig<T>[];
    onSubmit: FormEventHandler<HTMLFormElement>;
    backToList: () => void;
    serverError: string | null;
    clearServerError: () => void;
  };
}) {
  const { form, fields } = props.page;
  const saving = form.formState.isSubmitting;
  return (
    <FormProvider {...(form as unknown as UseFormReturn<T>)}>
      <FormPage
        title={props.title}
        description={props.description}
        back={props.back}
        onSubmit={props.page.onSubmit}
        footerActions={
          <FormActions
            mode="create"
            isSubmitting={saving}
            onCancel={props.page.backToList}
            submitLabel={props.submitLabel}
          />
        }
      >
        <FormErrorBanner message={props.page.serverError} onDismiss={props.page.clearServerError} />
        <FormSection title={props.section}>
          <div className="md:col-span-2">
            <FormFields fields={fields} mode="create" disabled={saving} />
          </div>
        </FormSection>
      </FormPage>
      <UnsavedChangesPrompt control={form.control as unknown as UseFormReturn<T>['control']} />
    </FormProvider>
  );
}
