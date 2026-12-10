import { toast } from 'sonner';
import { z } from 'zod';
import { useChangePasswordMutation } from '@/features/auth/api';
import ThrowErrorMessage from '@/lib/throw-error';
import { useEntityForm } from '@/shared/forms';

const password = z.string().min(8, 'Use at least 8 characters');

const changePasswordSchema = z.object({
  oldPassword: password,
  newPassword: password,
  confirmPassword: password,
});
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

const EMPTY: ChangePasswordValues = { oldPassword: '', newPassword: '', confirmPassword: '' };

/** Change password while signed in; same checks, request and toasts as before. */
export function useChangePasswordForm() {
  const form = useEntityForm({ schema: changePasswordSchema, defaultValues: EMPTY });
  const [changePassword] = useChangePasswordMutation();

  const submit = async ({ oldPassword, newPassword, confirmPassword }: ChangePasswordValues) => {
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (oldPassword === newPassword) {
      toast.error('New password must be different from current password');
      return;
    }
    try {
      await changePassword({ oldPassword, newPassword }).unwrap();
      toast.success('Password changed successfully');
      form.reset(EMPTY);
    } catch (error) {
      ThrowErrorMessage(error);
    }
  };

  return {
    form,
    isSaving: form.formState.isSubmitting,
    onSubmit: (event?: React.BaseSyntheticEvent) => void form.handleSubmit(submit)(event),
  };
}
