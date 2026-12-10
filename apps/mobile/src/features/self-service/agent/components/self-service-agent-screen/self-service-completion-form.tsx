import { ParcelExemptionFields } from '@mobile/features/parcel-create/components/parcel-create-screen/parcel-exemption-fields';
import { AppText, Button, Card, SelectField, TextField } from '@mobile/components/ui/v2';
import { StyleSheet, Switch, View } from 'react-native';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type {
  CompleteSelfServiceDraftInput,
  SelfServiceDraft,
  UpdateSelfServiceDraftInput,
} from '../../types';
import { useSelfServiceCompletionForm } from '../../hooks';
import { ParcelChargeAgentField } from '@mobile/features/parcel-create/components/parcel-create-screen';
import { SelfServiceDraftSummary } from './self-service-draft-summary';
import { SelfServicePickupLocationField } from './self-service-pickup-location-field';

type Props = {
  draft: SelfServiceDraft;
  saving: boolean;
  canComplete: boolean;
  onBack: () => void;
  ownsClaim: boolean;
  onRelease: () => Promise<void>;
  onClaim: () => Promise<void>;
  onComplete: (input: CompleteSelfServiceDraftInput) => Promise<unknown>;
  onUpdateDraft: (input: UpdateSelfServiceDraftInput) => Promise<boolean>;
};

const PAYMENT_OPTIONS = [
  { value: 'SENDER', label: 'Sender pays' },
  { value: 'RECEIVER', label: 'Receiver pays' },
  { value: 'SPLIT', label: 'Split payment' },
];

export function SelfServiceCompletionForm({
  draft,
  saving,
  canComplete,
  ownsClaim,
  onRelease,
  onBack,
  onClaim,
  onComplete,
  onUpdateDraft,
}: Props) {
  const {
    parcelDetails,
    setParcelDetails,
    chargeCedis,
    setChargeCedis,
    pickupLocationId,
    setPickupLocationId,
    locationOptions,
    locationsLoading,
    locationsFailed,
    locationError,
    retryLocations,
    paymentResponsibility,
    setPaymentResponsibility,
    senderPartialPaymentCedis,
    setSenderPartialPaymentCedis,
    callSender,
    setCallSender,
    homeDeliveryRequested,
    setHomeDeliveryRequested,
    valid,
    submit,
    chargeAgent,
    exemption,
  } = useSelfServiceCompletionForm(draft, canComplete && ownsClaim, onComplete);

  return (
    <>
      <SelfServiceDraftSummary
        draft={draft}
        saving={saving}
        canEdit={canComplete && ownsClaim}
        onUpdateDraft={onUpdateDraft}
      />

      {!canComplete ? (
        <AppText variant="subhead" tone="subtle" style={styles.text}>
          Read-only. `CanCompleteSelfServiceBookings` is required to claim or complete this draft.
        </AppText>
      ) : !draft.claimedBy ? (
        <Card>
          <AppText variant="subhead" tone="muted" style={styles.text}>
            Claim this draft before entering the authoritative charge and payment responsibility.
          </AppText>
          <Button title="Claim draft" loading={saving} onPress={() => void onClaim()} />
        </Card>
      ) : !ownsClaim ? (
        <AppText variant="subhead" tone="subtle" style={styles.text}>
          Another agent is working on this booking.
        </AppText>
      ) : (
        <Card>
          <Button
            title="Unclaim draft"
            variant="ghost"
            disabled={saving}
            onPress={() => void onRelease()}
          />
          <TextField
            label="Parcel details"
            value={parcelDetails}
            onChangeText={setParcelDetails}
            placeholder="Enter parcel details recorded by the completing officer"
            multiline
            maxLength={255}
          />
          <ParcelExemptionFields exemption={exemption} />
          {exemption.exemptionType == null ? (
            <>
              <TextField
                label="Charge (GHS)"
                value={chargeCedis}
                onChangeText={setChargeCedis}
                keyboardType="decimal-pad"
                placeholder="0.00"
              />
            </>
          ) : null}
          <SelfServicePickupLocationField
            value={pickupLocationId}
            options={locationOptions}
            onChange={setPickupLocationId}
            loading={locationsLoading}
            failed={locationsFailed}
            error={locationError}
            onRetry={retryLocations}
          />
          {exemption.exemptionType == null ? <ParcelChargeAgentField {...chargeAgent} /> : null}
          <View style={styles.callSenderRow}>
            <View style={styles.callSenderText}>
              <AppText variant="footnote" weight="600" tone="muted">
                CS — Call Sender before deliver to Receiver
              </AppText>
              <AppText variant="subhead" tone="muted" style={styles.text}>
                Turn on if the sender asked to be called before the receiver gets the parcel. CS is
                marked on the sticker.
              </AppText>
            </View>
            <Switch value={callSender} onValueChange={setCallSender} />
          </View>
          <View style={styles.callSenderRow}>
            <View style={styles.callSenderText}>
              <AppText variant="footnote" weight="600" tone="muted">
                Home delivery
              </AppText>
            </View>
            <Switch
              accessibilityLabel="Home delivery"
              value={homeDeliveryRequested}
              onValueChange={setHomeDeliveryRequested}
            />
          </View>
          {exemption.exemptionType == null ? (
            <SelectField
              label="Payment responsibility"
              value={paymentResponsibility}
              options={PAYMENT_OPTIONS}
              onChange={(value) => setPaymentResponsibility(value as typeof paymentResponsibility)}
            />
          ) : null}
          {exemption.exemptionType == null && paymentResponsibility === 'SPLIT' ? (
            <View>
              <TextField
                label="Sender partial payment (GHS)"
                value={senderPartialPaymentCedis}
                onChangeText={setSenderPartialPaymentCedis}
                keyboardType="decimal-pad"
                placeholder="0.00"
              />
            </View>
          ) : null}
          <Button
            title="Complete booking"
            loading={saving}
            disabled={!valid}
            onPress={() => void submit()}
          />
        </Card>
      )}
      <Button title="Back to drafts" variant="ghost" onPress={onBack} />
    </>
  );
}

const styles = StyleSheet.create({
  text: { ...mobileTextStyles.subhead },
  callSenderRow: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.sm },
  callSenderText: { flex: 1 },
});
