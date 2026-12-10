import { Text } from 'react-native';
import { AppText, Button, Card, TextField } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useBatchOtpResend } from '@/features/operations/parcel-batch-handover/hooks/shared';
import { formatBatchAmount } from '@/features/operations/parcel-batch-handover/utils';
import type { BatchOtpSession } from '@/shared/shipments/parcel-batch-handover';
import type { useMobileBatchHandover } from '../../hooks';
import { MobileBatchChannel } from './mobile-batch-channel';
import { MobileBatchCheckout } from './mobile-batch-checkout';

export function MobileBatchVerification({
  flow,
  session,
  whatsappAvailable,
}: {
  flow: ReturnType<typeof useMobileBatchHandover>;
  session: BatchOtpSession;
  whatsappAvailable: boolean;
}) {
  const { theme } = useAppearance();
  const seconds = useBatchOtpResend(session.resendAt);
  return (
    <>
      <Card>
        <AppText variant="subhead" weight="600">
          {flow.selected.length} selected parcels
        </AppText>
        {flow.selected.map((parcel) => (
          <Text key={parcel.id} style={{ color: theme.colors.textMuted }}>
            {parcel.trackingCode}
          </Text>
        ))}
        {flow.totalPsw > 0 ? (
          <AppText variant="subhead" weight="600">
            Amount due {formatBatchAmount(flow.totalPsw)}
          </AppText>
        ) : null}
      </Card>
      <Card>
        {flow.proof ? (
          <MobileBatchCheckout flow={flow} />
        ) : (
          <>
            <AppText variant="footnote" weight="600" tone="muted">
              Six-digit OTP sent to {flow.telephone}
            </AppText>
            <TextField
              accessibilityLabel="Six-digit OTP"
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              maxLength={6}
              editable={!flow.busy}
              value={flow.otp}
              onChangeText={(value) => flow.setOtp(value.replace(/\D/g, ''))}
            />
            <Button
              title="Verify OTP"
              disabled={flow.busy || flow.otp.length !== 6}
              onPress={() => void flow.verifyOtp()}
            />
          </>
        )}
        <MobileBatchChannel
          available={whatsappAvailable}
          channel={flow.channel}
          disabled={flow.busy || seconds > 0}
          onChange={flow.setChannel}
        />
        <Button
          title={seconds > 0 ? `Resend in ${seconds}s` : 'Send new OTP'}
          variant="secondary"
          disabled={flow.busy || seconds > 0}
          onPress={() => void flow.sendOtp()}
        />
        <Button
          title="Change selection"
          variant="ghost"
          disabled={flow.busy}
          onPress={flow.changeSelection}
        />
      </Card>
    </>
  );
}
