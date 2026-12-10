import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useForgotPasswordMutation } from '@/features/auth/api';
import ThrowErrorMessage from '@/lib/throw-error';

/** Sends a reset OTP to the email; the reply is the same whether or not the account exists. */
export function useForgotPassword() {
  const [email, setEmail] = useState('');
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await forgotPassword({ email }).unwrap();
      toast.success('If the email exists, a 6-digit OTP has been sent');
    } catch (error) {
      ThrowErrorMessage(error);
    }
  };

  return { email, setEmail, isLoading, onSubmit };
}
