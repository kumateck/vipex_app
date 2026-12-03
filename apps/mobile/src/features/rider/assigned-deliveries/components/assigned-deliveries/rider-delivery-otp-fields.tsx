import { Keyboard, Text, View } from 'react-native';
import { AppButton, AppInput } from '@mobile/components/ui';
import { useAppearance } from '@mobile/providers/appearance-provider';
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
  const { theme } = useAppearance();
  const codeTime = `${Math.floor(otp.remaining / 60)}:${String(otp.remaining % 60).padStart(2, '0')}`;
  if (otp.token) {
    return (
      <Text style={{ color: theme.colors.text }}>
        Receiver verified. Confirm handover within {codeTime}.
      </Text>
    );
  }

  function verify() {
    Keyboard.dismiss();
    void otp.verify();
  }

  return (
    <View style={{ gap: mobileSpacing.sm }}>
      {otp.error ? (
        <Text accessibilityRole="alert" style={{ color: theme.colors.danger }}>
          {otp.error}
        </Text>
      ) : null}
      {otp.sent ? (
        <>
          <Text style={{ color: theme.colors.text }}>
            {telephone ? `Code sent to ${telephone}. ` : 'Code sent. '}Expires in {codeTime}.
          </Text>
          <AppInput
            accessibilityLabel="Receiver OTP"
            placeholder="Six-digit code"
            keyboardType="number-pad"
            returnKeyType="done"
            value={otp.code}
            onChangeText={otp.setCode}
            editable={!otp.busy && !disabled}
            onSubmitEditing={verify}
          />
          <AppButton
            title="Verify OTP"
            loading={otp.action === 'verify'}
            disabled={disabled || otp.busy || otp.code.length !== 6}
            onPress={verify}
          />
        </>
      ) : otp.hasSent ? (
        <Text style={{ color: theme.colors.text }}>
          The code or verification expired. Send a new code.
        </Text>
      ) : null}
      <AppButton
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
