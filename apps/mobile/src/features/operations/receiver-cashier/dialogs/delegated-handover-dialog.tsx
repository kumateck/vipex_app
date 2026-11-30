import { Modal, ScrollView, Text } from 'react-native';
import { AppButton, AppCard, AppInput, AppSelectField } from '@mobile/components/ui/mobile';
import { CustomerSignaturePad } from '@mobile/components/courier';
import { PaymentMethod } from '@mobile/constants/payment';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useDelegatedHandover } from '../hooks/use-delegated-handover';

const methods = [
  { value: String(PaymentMethod.CASH), label: 'Cash' },
  { value: String(PaymentMethod.TELECEL), label: 'Telecel Cash' },
  { value: String(PaymentMethod.AIRTEL), label: 'AT Money' },
];

export function DelegatedHandoverDialog({
  parcelId,
  delegationId,
  ownerName,
  onClose,
  onSaved,
}: {
  parcelId: string;
  delegationId: string;
  ownerName: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const state = useDelegatedHandover(parcelId, delegationId, onSaved);
  const { theme } = useAppearance();
  const { details, otp } = state;
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: 'center' }}
      >
        <AppCard>
          <Text accessibilityRole="header" style={{ color: theme.colors.text }}>
            Prepare handover for {ownerName}
          </Text>
          {state.error ? (
            <Text accessibilityRole="alert" style={{ color: theme.colors.danger }}>
              {state.error}
            </Text>
          ) : null}
          {state.handoverId ? (
            <>
              <CustomerSignaturePad disabled={state.busy} onChange={state.setSignature} />
              <AppButton
                title="Save signature for cashier"
                disabled={state.busy || !state.signature}
                onPress={() => void state.sign()}
              />
            </>
          ) : details ? (
            <>
              <Text style={{ color: theme.colors.text }}>
                {details.parcel.bookingCode} · {details.summary?.receiverName}
              </Text>
              {state.principalPsw !== undefined && state.storagePsw !== undefined ? (
                <Text style={{ color: theme.colors.text }}>
                  Amount due GHS {((state.principalPsw + state.storagePsw) / 100).toFixed(2)}
                </Text>
              ) : null}
              <AppSelectField
                label="Shelf picker"
                value={state.associateId}
                placeholder="Choose shelf picker"
                onValueChange={state.setSelectedStaff}
                disabled={Boolean(
                  details.parcel.shelfPickerStaffId ?? details.pickupQueue?.pickerStaffId,
                )}
                options={state.staff.map(({ id, fullname }) => ({ value: id, label: fullname }))}
              />
              {details.parcel.secondReceiverId ? (
                <AppSelectField
                  label="Collector"
                  value={state.target}
                  onValueChange={(value) => state.setTarget(value === 'second' ? 'second' : 'main')}
                  options={[
                    { value: 'main', label: 'Main receiver' },
                    { value: 'second', label: 'Second receiver' },
                  ]}
                />
              ) : null}
              <AppSelectField
                label="Payment method"
                value={String(state.method)}
                options={methods}
                onValueChange={(value) => state.setMethod(Number(value))}
              />
              {otp.verified ? (
                <Text style={{ color: theme.colors.success }}>Receiver OTP verified</Text>
              ) : null}
              <AppButton
                title={otp.sentAt ? 'Resend receiver OTP' : 'Send receiver OTP'}
                variant="secondary"
                disabled={state.busy || otp.requestPending || otp.verifyPending}
                onPress={() => void otp.request()}
              />
              {otp.sentAt && !otp.verified ? (
                <>
                  <AppInput
                    accessibilityLabel="Receiver OTP"
                    keyboardType="number-pad"
                    maxLength={6}
                    value={otp.code}
                    onChangeText={otp.setCode}
                    placeholder="Six-digit code"
                  />
                  <AppButton
                    title="Verify OTP"
                    disabled={otp.code.length !== 6 || otp.verifyPending}
                    onPress={() => void otp.verify()}
                  />
                </>
              ) : null}
              <AppButton
                title="Request signature"
                loading={state.busy}
                disabled={
                  state.busy ||
                  !otp.verified ||
                  !state.associateId ||
                  state.principalPsw === undefined ||
                  state.storagePsw === undefined
                }
                onPress={() => void state.prepare()}
              />
            </>
          ) : !state.error ? (
            <Text style={{ color: theme.colors.textMuted }}>Loading parcel…</Text>
          ) : null}
          <AppButton title="Close" variant="plain" disabled={state.busy} onPress={onClose} />
        </AppCard>
      </ScrollView>
    </Modal>
  );
}
