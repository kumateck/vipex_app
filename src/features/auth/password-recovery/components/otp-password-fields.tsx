import { Fragment } from 'react';
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from '@/components/ui';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordField } from '@/features/auth/components/password-field';
import type { OtpPasswordForm } from '../hooks/use-otp-password-form';
import { OTP_LENGTH } from '../utils/password-recovery';

const SLOTS = Array.from({ length: OTP_LENGTH }, (_, index) => index);

/** Email, 6-digit OTP, new password and confirmation. */
export function OtpPasswordFields({
  form,
  emailId,
  passwordLabel,
}: {
  form: OtpPasswordForm;
  emailId: string;
  passwordLabel: string;
}) {
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor={emailId}>Email</Label>
        <Input
          id={emailId}
          type="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={(e) => form.setEmail(e.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label>OTP Code</Label>
        <InputOTP maxLength={OTP_LENGTH} value={form.otp} onChange={form.setOtp} pattern="^[0-9]+$">
          {SLOTS.map((index) => (
            <Fragment key={index}>
              {index > 0 ? <InputOTPSeparator className="mx-0.5" /> : null}
              <InputOTPGroup>
                <InputOTPSlot index={index} />
              </InputOTPGroup>
            </Fragment>
          ))}
        </InputOTP>
      </div>
      <PasswordField
        id="password"
        label={passwordLabel}
        value={form.password}
        onChange={(e) => form.setPassword(e.target.value)}
        minLength={8}
        autoComplete="new-password"
        required
      />
      <PasswordField
        id="confirm"
        label="Confirm Password"
        value={form.confirm}
        onChange={(e) => form.setConfirm(e.target.value)}
        minLength={8}
        autoComplete="new-password"
        required
      />
    </>
  );
}
