import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { getReceiverOtpRemainingSeconds } from '@/shared/shipments/receiver-otp-session';
import type { PickupOtpVerification } from './use-pickup-otp-verification';
import { OtpChannelToggle } from '../otp-channel-toggle';

type PhoneSlot = 'primary' | 'secondary';

function useCountdownSeconds(expiresAt: string | null) {
  const [remaining, setRemaining] = useState(() =>
    getReceiverOtpRemainingSeconds(expiresAt, Date.now()),
  );

  useEffect(() => {
    if (!expiresAt) {
      setRemaining(0);
      return;
    }
    const tick = () => setRemaining(getReceiverOtpRemainingSeconds(expiresAt, Date.now()));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  return remaining;
}

type Props = {
  otp: PickupOtpVerification;
  receiverPhone?: string | null;
  receiverPhone2?: string | null;
  phoneSlot: PhoneSlot;
  onPhoneSlotChange: (slot: PhoneSlot) => void;
};

export function PickupOtpVerificationSection({
  otp,
  receiverPhone,
  receiverPhone2,
  phoneSlot,
  onPhoneSlotChange,
}: Props) {
  const remainingSeconds = useCountdownSeconds(otp.otpVerified ? null : otp.otpExpiresAt);
  const isExpired = Boolean(otp.otpSentAt) && remainingSeconds <= 0;
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const hasSecondPhone = Boolean(receiverPhone2);
  const activePhone = phoneSlot === 'secondary' ? receiverPhone2 : receiverPhone;

  const handleSend = async () => {
    const isResend = Boolean(otp.otpSentAt);
    try {
      if (await otp.request(isResend)) {
        toast.success(isResend ? 'Collection OTP resent to the customer' : 'Collection OTP sent');
      }
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to send collection OTP');
    }
  };

  const handleVerify = async () => {
    try {
      await otp.verify();
      toast.success('Customer presence confirmed');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Invalid collection OTP');
    }
  };

  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Label>Customer at Premises</Label>
          <p className="text-xs text-muted-foreground">
            Verify the customer&apos;s collection OTP before releasing the parcel.
          </p>
        </div>
        {otp.otpVerified ? (
          <Badge variant="outline" className="border-status-success text-status-success">
            Verified
          </Badge>
        ) : null}
      </div>

      {otp.restoreError ? (
        <div role="alert" className="space-y-2 text-sm text-destructive">
          <p>{otp.restoreError}</p>
          <Button type="button" variant="outline" onClick={() => void otp.retryRestore()}>
            Retry OTP recovery
          </Button>
        </div>
      ) : null}
      {otp.otpVerified ? (
        <p className="text-xs text-muted-foreground">
          Customer presence confirmed with the one-time collection code.
        </p>
      ) : (
        <>
          {hasSecondPhone ? (
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                Send to which number? (main receiver has two on file)
              </Label>
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                value={phoneSlot}
                onValueChange={(value) => {
                  if (value) onPhoneSlotChange(value as PhoneSlot);
                }}
              >
                <ToggleGroupItem value="primary">{receiverPhone || 'Phone 1'}</ToggleGroupItem>
                <ToggleGroupItem value="secondary">{receiverPhone2 || 'Phone 2'}</ToggleGroupItem>
              </ToggleGroup>
            </div>
          ) : null}

          <OtpChannelToggle
            value={otp.otpChannel}
            onChange={otp.setOtpChannel}
            disabled={otp.otpRequestPending}
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleSend()}
              disabled={otp.otpRequestPending || otp.otpVerifyPending || Boolean(otp.restoreError)}
            >
              {otp.isRestoring
                ? 'Restoring OTP…'
                : otp.otpRequestPending
                  ? 'Sending...'
                  : otp.otpSentAt
                    ? 'Resend OTP'
                    : 'Send Collection OTP'}
            </Button>
            {otp.otpSentAt ? (
              <span
                className={isExpired ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}
              >
                {isExpired
                  ? 'Code expired. Resend to try again.'
                  : `Expires in ${minutes}:${String(seconds).padStart(2, '0')}`}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">
                A 6-digit code will be sent to the main receiver
                {activePhone ? ` (${activePhone})` : ''}.
              </span>
            )}
          </div>

          {otp.otpSentAt && !isExpired ? (
            <div className="flex items-center gap-2">
              <Input
                value={otp.otpCode}
                onChange={(event) =>
                  otp.setOtpCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                }
                placeholder="Enter 6-digit OTP"
                inputMode="numeric"
                maxLength={6}
              />
              <Button
                type="button"
                size="sm"
                onClick={() => void handleVerify()}
                disabled={otp.otpVerifyPending || otp.otpCode.length !== 6}
              >
                {otp.otpVerifyPending ? 'Verifying...' : 'Verify Customer'}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
