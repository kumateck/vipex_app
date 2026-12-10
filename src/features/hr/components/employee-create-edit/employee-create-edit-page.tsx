import { Controller, FormProvider } from 'react-hook-form';
import { ImageUploadField } from '@/features/uploads/components/image-upload-field';
import {
  type FormFieldConfig,
  FormActions,
  FormErrorBanner,
  FormFields,
  FormFieldsSkeleton,
  UnsavedChangesPrompt,
} from '@/shared/forms';
import { FormPage, FormSection } from '@/shared/layout';
import { useEmployeeForm } from '../../hooks/use-employee-form';
import type { EmployeeFormValues } from '../../utils/employee-form';
import {
  EMPLOYMENT_DATE_FIELDS,
  PAYMENT_FIELDS,
  PERSONAL_FIELDS,
} from '../../utils/employee-form-fields';

/** Add or edit an employee (ERP form template, shared form builder). */
export function EmployeeCreateEditPage() {
  const page = useEmployeeForm();
  const { form, isEditing } = page;
  const mode = isEditing ? 'edit' : 'create';
  const saving = form.formState.isSubmitting;
  const fields = (list: readonly FormFieldConfig<EmployeeFormValues>[]) =>
    page.isLoading ? (
      <FormFieldsSkeleton />
    ) : (
      <FormFields fields={list} mode={mode} disabled={saving} />
    );

  return (
    <FormProvider {...form}>
      <FormPage
        title={isEditing ? 'Edit employee' : 'Add employee'}
        description="Personal details, how the employee is paid, and where they work."
        back={{ to: '/hr/employees', label: 'Employees' }}
        onSubmit={page.onSubmit}
        error={page.loadError}
        onRetry={page.retry}
        footerActions={
          <FormActions
            mode={mode}
            isSubmitting={saving}
            onCancel={page.backToList}
            submitLabel={isEditing ? 'Save changes' : 'Create employee'}
          />
        }
      >
        <FormErrorBanner message={page.serverError} onDismiss={page.clearServerError} />
        <FormSection title="Personal details">
          <div className="md:col-span-2">
            <Controller
              control={form.control}
              name="profileImageUrl"
              render={({ field }) => (
                <ImageUploadField
                  id="employee-profile-image"
                  label="Profile image"
                  value={field.value || null}
                  onChange={(value) => field.onChange(value ?? '')}
                  helperText="Optional employee profile photo."
                  disabled={saving || page.isLoading}
                />
              )}
            />
          </div>
          <div className="md:col-span-2">{fields(PERSONAL_FIELDS)}</div>
        </FormSection>
        <FormSection
          title="Payment"
          description="Bank details are needed for bank payment, a number for mobile money."
        >
          <div className="md:col-span-2">{fields(PAYMENT_FIELDS)}</div>
        </FormSection>
        <FormSection title="Placement and employment">
          <div className="md:col-span-2">{fields(page.placement)}</div>
        </FormSection>
        {isEditing ? (
          <FormSection title="Confirmation and termination">
            <div className="md:col-span-2">{fields(EMPLOYMENT_DATE_FIELDS)}</div>
          </FormSection>
        ) : null}
      </FormPage>
      <UnsavedChangesPrompt control={form.control} />
    </FormProvider>
  );
}
