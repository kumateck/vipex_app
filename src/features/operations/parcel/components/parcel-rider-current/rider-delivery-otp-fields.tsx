import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { RiderDeliveryOtp } from '../../hooks/use-rider-delivery-otp';

export function RiderDeliveryOtpFields({ otp }: { otp: RiderDeliveryOtp }) {
  if (otp.token) return <p className="font-semibold">Receiver OTP verified</p>;
  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" disabled={otp.busy} onClick={() => void otp.send()}>
        {otp.sent || otp.expired ? 'Resend receiver OTP' : 'Send receiver OTP'}
      </Button>
      {otp.expired ? (
        <p role="status" className="text-sm text-muted-foreground">
          {otp.verificationExpired
            ? 'Verification expired. Send and verify a new code to sign.'
            : 'The code expired. Send a new code.'}
        </p>
      ) : null}
      {otp.sent ? (
        <div className="flex gap-2">
          <Input
            aria-label="Receiver OTP"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otp.code}
            onChange={(event) => otp.setCode(event.target.value)}
            disabled={otp.busy}
          />
          <Button
            type="button"
            disabled={otp.busy || otp.code.length !== 6}
            onClick={() => void otp.verify()}
          >
            Verify OTP
          </Button>
        </div>
      ) : null}
    </div>
  );
}
