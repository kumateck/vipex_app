import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useResetPasswordMutation } from '@/features/auth/api';
import ThrowErrorMessage from '@/lib/throw-error';
import { useOtpPasswordForm } from './use-otp-password-form';

/** Resets an active account's password with the emailed OTP, then opens sign in. */
export function useResetPassword() {
  const navigate = useNavigate();
  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const form = useOtpPasswordForm(async (values) => {
    try {
      await resetPassword(values).unwrap();
      toast.success('Password reset successful. Please login.');
      navigate('/login');
    } catch (error) {
      ThrowErrorMessage(error);
    }
  });
  return { form, isLoading };
}
