import { FormProvider } from 'react-hook-form';
import { FormPage, FormSection } from '@/shared/layout';
import {
  FormActions,
  FormErrorBanner,
  FormFields,
  FormFieldsSkeleton,
  UnsavedChangesPrompt,
} from '@/shared/forms';
import { useFleetPolicyForm } from '../../hooks/use-fleet-policy-form';

/** Create and edit fleet procurement policy rule, built from the shared form builder. */
export function ProcurementFleetPolicyForm({ mode }: { mode: 'create' | 'edit' }) {
  const policy = useFleetPolicyForm(mode);
  const { form } = policy;
  const isSubmitting = form.formState.isSubmitting;
  return (
    <FormProvider {...form}>
      <FormPage
        title={policy.isEdit ? 'Edit fleet policy rule' : 'Create fleet policy rule'}
        description="How fleet low-stock demands are raised: urgency, preferred supplier and quantity multiplier."
        back={{ to: '/procurement/fleet-policies', label: 'Fleet policies' }}
        onSubmit={policy.onSubmit}
        error={policy.loadError}
        onRetry={policy.retry}
        footerActions={
          <FormActions
            mode={mode}
            isSubmitting={isSubmitting}
            onCancel={policy.backToList}
            submitLabel={policy.isEdit ? 'Save changes' : 'Create rule'}
          />
        }
      >
        <FormErrorBanner message={policy.serverError} onDismiss={policy.clearServerError} />
        <FormSection title="Policy rule">
          {policy.isLoading ? (
            <FormFieldsSkeleton />
          ) : (
            <FormFields fields={policy.fields} mode={mode} disabled={isSubmitting} />
          )}
        </FormSection>
      </FormPage>
      <UnsavedChangesPrompt control={form.control} />
    </FormProvider>
  );
}
