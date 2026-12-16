import { Keyboard, View } from 'react-native';
import { AppText, Button, TextField } from '@mobile/components/ui/v2';
import { mobileSpacing } from '@mobile/theme/layout';
import type { useRiderDeliveryOtp } from '../../hooks/use-rider-delivery-otp';

export function RiderDeliveryOtpFields({
  otp,
  disabled,
  telephone,
}: {
  otp: ReturnType<typeof useRiderDeliveryOtp>;
  disabled: boolean;
  telephone?: string | null;
}) {
  const minutes = Math.floor(otp.remaining / 60);
  const seconds = String(otp.remaining % 60).padStart(2, '0');
  const codeTime =
    minutes < 60
      ? `${minutes}:${seconds}`
      : `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${seconds}`;
  if (otp.token) {
    return (
      <AppText variant="subhead">Receiver verified. Confirm handover within {codeTime}.</AppText>
    );
  }

  function verify() {
    Keyboard.dismiss();
    void otp.verify();
  }

  return (
    <View style={{ gap: mobileSpacing.sm }}>
      {otp.error ? (
        <AppText accessibilityRole="alert" variant="subhead" tone="danger">
          {otp.error}
        </AppText>
      ) : null}
      {otp.sent ? (
        <>
          <AppText variant="subhead">
            {telephone ? `Code sent to ${telephone}. ` : 'Code sent. '}Expires in {codeTime}.
          </AppText>
          <TextField
            accessibilityLabel="Receiver OTP"
            placeholder="Six-digit code"
            keyboardType="number-pad"
            returnKeyType="done"
            value={otp.code}
            onChangeText={otp.setCode}
            editable={!otp.busy && !disabled}
            onSubmitEditing={verify}
          />
          <Button
            title="Verify OTP"
            loading={otp.action === 'verify'}
            disabled={disabled || otp.busy || otp.code.length !== 6}
            onPress={verify}
          />
        </>
      ) : otp.verificationExpired ? (
        <AppText variant="subhead">
          Verification expired. Send and verify a new code to sign.
        </AppText>
      ) : otp.hasSent ? (
        <AppText variant="subhead">The code expired. Send a new code.</AppText>
      ) : null}
      <Button
        title={
          otp.resendIn > 0
            ? `Resend in ${otp.resendIn}s`
            : otp.hasSent
              ? 'Resend receiver OTP'
              : 'Send receiver OTP'
        }
        variant="secondary"
        loading={otp.action === 'send'}
        disabled={disabled || otp.busy || otp.resendIn > 0}
        onPress={() => void otp.send()}
      />
    </View>
  );
}
