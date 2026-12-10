import { Controller, type Control } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { PasswordField } from '@/features/auth/components/password-field';
import { FormSection, PageHeader, PageShell } from '@/shared/layout';
import { useChangePasswordForm, type ChangePasswordValues } from '../hooks';

const FIELDS: {
  name: keyof ChangePasswordValues;
  label: string;
  autoComplete: string;
}[] = [
  { name: 'oldPassword', label: 'Current Password', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'New Password', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'Confirm New Password', autoComplete: 'new-password' },
];

function PasswordInput({
  control,
  field,
  disabled,
}: {
  control: Control<ChangePasswordValues>;
  field: (typeof FIELDS)[number];
  disabled: boolean;
}) {
  return (
    <Controller
      control={control}
      name={field.name}
      render={({ field: input, fieldState }) => (
        <PasswordField
          {...input}
          id={field.name}
          label={field.label}
          autoComplete={field.autoComplete}
          error={fieldState.error?.message}
          disabled={disabled}
          required
        />
      )}
    />
  );
}

/** Signed-in password change: current password, new password and confirmation. */
export function ChangePasswordPage() {
  const { form, isSaving, onSubmit } = useChangePasswordForm();

  return (
    <PageShell width="form">
      <PageHeader
        title="Change Password"
        description="Update your password while signed in using your current password."
      />
      <form noValidate onSubmit={onSubmit}>
        <FormSection title="Password" columns={1}>
          {FIELDS.map((field) => (
            <PasswordInput
              key={field.name}
              control={form.control}
              field={field}
              disabled={isSaving}
            />
          ))}
          <Button type="submit" className="w-full" disabled={isSaving}>
            {isSaving ? <Spinner aria-hidden="true" /> : null}
            {isSaving ? 'Updating password...' : 'Change Password'}
          </Button>
        </FormSection>
      </form>
    </PageShell>
  );
}
