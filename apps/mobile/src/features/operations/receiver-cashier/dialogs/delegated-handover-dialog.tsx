import { Modal, ScrollView, Text } from 'react-native';
import { AppText, Button, Card, SelectField, TextField } from '@mobile/components/ui/v2';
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
        <Card>
          <Text accessibilityRole="header" style={{ color: theme.colors.text }}>
            Prepare handover for {ownerName}
          </Text>
          {state.error ? (
            <AppText accessibilityRole="alert" variant="subhead" tone="danger">
              {state.error}
            </AppText>
          ) : null}
          {state.handoverId ? (
            <>
              <CustomerSignaturePad disabled={state.busy} onChange={state.setSignature} />
              <Button
                title="Save signature for cashier"
                disabled={state.busy || !state.signature}
                onPress={() => void state.sign()}
              />
            </>
          ) : details ? (
            <>
              <AppText variant="subhead">
                {details.parcel.bookingCode} · {details.summary?.receiverName}
              </AppText>
              {state.principalPsw !== undefined && state.storagePsw !== undefined ? (
                <AppText variant="subhead">
                  Amount due GHS {((state.principalPsw + state.storagePsw) / 100).toFixed(2)}
                </AppText>
              ) : null}
              <SelectField
                label="Shelf picker"
                value={state.associateId}
                placeholder="Choose shelf picker"
                onChange={state.setSelectedStaff}
                disabled={Boolean(
                  details.parcel.shelfPickerStaffId ?? details.pickupQueue?.pickerStaffId,
                )}
                options={state.staff.map(({ id, fullname }) => ({ value: id, label: fullname }))}
              />
              {details.parcel.secondReceiverId ? (
                <SelectField
                  label="Collector"
                  value={state.target}
                  onChange={(value) => state.setTarget(value === 'second' ? 'second' : 'main')}
                  options={[
                    { value: 'main', label: 'Main receiver' },
                    { value: 'second', label: 'Second receiver' },
                  ]}
                />
              ) : null}
              <SelectField
                label="Payment method"
                value={String(state.method)}
                options={methods}
                onChange={(value) => state.setMethod(Number(value))}
              />
              {otp.verified ? (
                <AppText variant="subhead" tone="success">
                  Receiver OTP verified
                </AppText>
              ) : null}
              <Button
                title={otp.sentAt ? 'Resend receiver OTP' : 'Send receiver OTP'}
                variant="secondary"
                disabled={state.busy || otp.requestPending || otp.verifyPending}
                onPress={() => void otp.request()}
              />
              {otp.sentAt && !otp.verified ? (
                <>
                  <TextField
                    accessibilityLabel="Receiver OTP"
                    keyboardType="number-pad"
                    maxLength={6}
                    value={otp.code}
                    onChangeText={otp.setCode}
                    placeholder="Six-digit code"
                  />
                  <Button
                    title="Verify OTP"
                    disabled={otp.code.length !== 6 || otp.verifyPending}
                    onPress={() => void otp.verify()}
                  />
                </>
              ) : null}
              <Button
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
            <AppText variant="subhead" tone="muted">
              Loading parcel…
            </AppText>
          ) : null}
          <Button title="Close" variant="ghost" disabled={state.busy} onPress={onClose} />
        </Card>
      </ScrollView>
    </Modal>
  );
}
