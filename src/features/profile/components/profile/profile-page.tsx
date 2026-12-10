import { FormProvider } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  FormActions,
  FormErrorBanner,
  FormFields,
  FormFieldsSkeleton,
  UnsavedChangesPrompt,
} from '@/shared/forms';
import { FormPage, FormSection } from '@/shared/layout';
import { useProfilePage } from '../../hooks/use-profile-page';
import { PROFILE_FIELDS } from '../../utils/profile-form';
import { ProfileAccountFields, ProfileScreenTimeoutField } from './profile-form-fields';

/** Own profile page: personal details (edit on demand), account facts and screen timeout. */
export function ProfilePage() {
  const profile = useProfilePage();
  const { form, isEditing } = profile;
  const isSubmitting = form.formState.isSubmitting;
  return (
    <FormProvider {...form}>
      <FormPage
        title="Profile"
        description="View and update your personal profile information."
        onSubmit={profile.onSubmit}
        error={profile.loadError}
        onRetry={() => void profile.retry()}
        footerActions={
          isEditing ? (
            <FormActions mode="edit" isSubmitting={isSubmitting} onCancel={profile.cancelEdit} />
          ) : (
            <Button type="button" onClick={profile.startEdit} disabled={profile.isLoading}>
              Edit profile
            </Button>
          )
        }
      >
        <FormErrorBanner message={profile.serverError} onDismiss={profile.clearServerError} />
        <FormSection title="Personal details">
          {profile.isLoading ? (
            <FormFieldsSkeleton />
          ) : (
            <FormFields
              fields={PROFILE_FIELDS}
              mode={isEditing ? 'edit' : 'view'}
              disabled={isSubmitting}
            />
          )}
        </FormSection>
        <FormSection title="Account" columns={1}>
          <ProfileAccountFields {...profile.account} />
        </FormSection>
        <FormSection title="Security" columns={1}>
          <ProfileScreenTimeoutField
            timeoutMinutes={profile.timeoutMinutes}
            onTimeoutChange={profile.onTimeoutChange}
            disabled={!profile.canChangeTimeout}
          />
        </FormSection>
      </FormPage>
      {isEditing ? <UnsavedChangesPrompt control={form.control} /> : null}
    </FormProvider>
  );
}
