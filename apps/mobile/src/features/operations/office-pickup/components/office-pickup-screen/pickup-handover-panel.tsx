import { useMemo } from 'react';
import { Button, Card, SelectField, SkeletonCard } from '@mobile/components/ui/v2';
import { Text, View } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { OfficePickupHandover } from '../../hooks';
import type { PickupContext } from '../../types';
import { getCurrentDayPickupQueue } from '../../utils';
import { PickupCardFields } from './pickup-card-fields';
import { PickupCollectorFields } from './pickup-collector-fields';
import { PickupOtpSection } from './pickup-otp-section';
import { PickupHandoverActions } from './pickup-handover-actions';
import { PickupQueueNotice, PickupSummaryCard } from './pickup-summary-card';
import { pickupStyles } from './office-pickup.styles';

type Props = {
  handover: OfficePickupHandover;
  context: PickupContext;
  isPickupOtpRequired: boolean;
  isPickupQueueEnabled: boolean;
  isWhatsAppAvailable: boolean;
};

export function PickupHandoverPanel(props: Props) {
  const { handover, context, isPickupOtpRequired, isPickupQueueEnabled } = props;
  const { parcel, resources, form, saving } = handover;
  const { theme } = useAppearance();
  const staffOptions = useMemo(
    () =>
      (resources?.staffOptions ?? []).map((staff) => ({ value: staff.id, label: staff.fullname })),
    [resources?.staffOptions],
  );
  if (!parcel) return null;
  const back = (
    <Button title="Back to parcels" variant="ghost" onPress={handover.close} disabled={saving} />
  );

  if (handover.loading) return <SkeletonCard lines={5} />;
  if (handover.loadError || !resources) {
    return (
      <>
        <Card>
          <Text style={[pickupStyles.title, { color: theme.colors.text }]}>
            Unable to load pickup details
          </Text>
          <Button title="Try again" variant="secondary" onPress={() => void handover.retry()} />
        </Card>
        {back}
      </>
    );
  }

  const assignedPicker = Boolean(
    resources.details.parcel.shelfPickerStaffId ||
      getCurrentDayPickupQueue(resources.details)?.pickerStaffId,
  );
  const currentQueue = getCurrentDayPickupQueue(resources.details);
  const muted = { color: theme.colors.textMuted };

  return (
    <>
      <PickupSummaryCard parcel={parcel} />
      {isPickupQueueEnabled ? <PickupQueueNotice queue={currentQueue} /> : null}
      <Card>
        <SelectField
          label="Shelf picker staff"
          value={form.pickerStaffId}
          options={staffOptions}
          disabled={saving || assignedPicker}
          placeholder="Select staff"
          onChange={form.setPickerStaffId}
        />
        <Text style={[pickupStyles.hint, muted]}>
          {context.locationName
            ? `Only active staff assigned to ${context.locationName} are shown.`
            : 'Your user account needs an assigned location before staff can be selected.'}
        </Text>
        <PickupCardFields
          label="Main receiver ID card"
          value={form.mainCard}
          onChange={form.setMainCard}
          receiverCards={resources.mainReceiverCards}
          cardOptions={resources.cardOptions}
          disabled={saving}
        />
      </Card>
      <PickupCollectorFields
        form={form}
        hasLinkedSecondReceiver={Boolean(parcel.secondReceiverId)}
        secondReceiverCards={resources.secondReceiverCards}
        cardOptions={resources.cardOptions}
        disabled={saving}
      />
      {isPickupOtpRequired ? (
        <PickupOtpSection
          otp={handover.otp}
          receiverPhone={parcel.receiverPhone}
          receiverPhone2={parcel.receiverPhone2}
          phoneSlot={handover.phoneSlot}
          onPhoneSlotChange={handover.setPhoneSlot}
          isWhatsAppAvailable={props.isWhatsAppAvailable}
          disabled={saving}
        />
      ) : (
        <View style={[pickupStyles.notice, { borderColor: theme.colors.warning }]}>
          <Text style={[pickupStyles.text, pickupStyles.strong, { color: theme.colors.text }]}>
            Pickup OTP is disabled for this branch
          </Text>
          <Text style={[pickupStyles.hint, muted]}>
            Continue without OTP only when processing an approved legacy record.
          </Text>
        </View>
      )}
      <PickupHandoverActions handover={handover} />
      {back}
    </>
  );
}
