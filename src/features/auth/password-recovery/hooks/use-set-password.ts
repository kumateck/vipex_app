import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useSetPasswordMutation } from '@/features/auth/api';
import ThrowErrorMessage from '@/lib/throw-error';
import { isAlreadyActiveError, withEmail } from '../utils/password-recovery';
import { useOtpPasswordForm } from './use-otp-password-form';

/**
 * First password for an invited user. If the account is already active, sends the user to
 * Forgot Password instead (as before).
 */
export function useSetPassword() {
  const navigate = useNavigate();
  const [setPassword, { isLoading }] = useSetPasswordMutation();
  const form = useOtpPasswordForm(async (values) => {
    try {
      await setPassword(values).unwrap();
      toast.success('Password set successfully. Please login.');
      navigate('/login');
    } catch (error) {
      if (isAlreadyActiveError(error)) {
        toast.error('Account already activated. Use Forgot Password to reset your password.');
        navigate(withEmail('/forgot', values.email));
        return;
      }
      ThrowErrorMessage(error);
    }
  });
  return { form, isLoading };
}
