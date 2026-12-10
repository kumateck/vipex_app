import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { OTP_LENGTH } from '../utils/password-recovery';

/** Email (prefilled from `?email=`), OTP and new password with confirmation. */
export function useOtpPasswordForm(
  onValid: (values: { email: string; otp: string; password: string }) => Promise<void>,
) {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get('email') ?? '');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (otp.length !== OTP_LENGTH) {
      toast.error('Enter the 6-digit OTP sent to your email.');
      return;
    }
    if (password !== confirm) {
      toast.error('Passwords do not match');
      return;
    }
    await onValid({ email, otp, password });
  };

  return {
    email,
    setEmail,
    otp,
    setOtp,
    password,
    setPassword,
    confirm,
    setConfirm,
    onSubmit,
    canSubmit: otp.length === OTP_LENGTH && Boolean(email.trim()),
  };
}

export type OtpPasswordForm = ReturnType<typeof useOtpPasswordForm>;
