import { ParcelExemptionFields } from './parcel-exemption-fields';
import { Switch, Text, View } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { BranchType } from '@mobile/constants/branch';
import { PaymentResponsibility } from '@mobile/constants/payment';
import type { BranchOption, LocationOption } from '@mobile/types/booking';
import { mobileTextStyles } from '@mobile/theme/layout';
import { AppCard, AppInput, AppLabel, AppSelectField } from '@mobile/components/ui/mobile';
import type { MobilePaymentResponsibility } from '../../mobile-parcel-payment-plan';
import { StickerPrintChoice } from './sticker-print-choice';
import { ParcelChargeAgentField } from './parcel-charge-agent-field';

const PAYMENT_RESPONSIBILITY_OPTIONS = [
  { value: String(PaymentResponsibility.SENDER), label: 'Sender pay — complete at cashier' },
  { value: String(PaymentResponsibility.RECIPIENT), label: 'To be paid — receiver pays' },
  { value: String(PaymentResponsibility.SPLIT), label: 'Partial payment — sender and receiver' },
];

type ParcelBookingFieldsProps = {
  branchOptions: BranchOption[];
  locationOptions: LocationOption[];
  userBranchId: string | null;
  destinationBranchId: string;
  pickupLocationId: string;
  parcelDetails: string;
  parcelContent: string;
  parcelValue: string;
  charge: string;
  senderPartialPayment: string;
  onSenderPartialPaymentChange: (amount: string) => void;
  exemption: React.ComponentProps<typeof ParcelExemptionFields>['exemption'];
  chargeAgent: React.ComponentProps<typeof ParcelChargeAgentField>;
  callSender: boolean;
  homeDeliveryRequested: boolean;
  onHomeDeliveryChange: (value: boolean) => void;
  paymentResponsibility: MobilePaymentResponsibility;
  printSticker: boolean;
  stickerCopies: string;
  onPrintStickerChange: (value: boolean) => void;
  onStickerCopiesChange: (value: string) => void;
  isLoadingBranches: boolean;
  isLoadingLocations: boolean;
  onDestinationChange: (value: string) => void;
  onPickupLocationChange: (value: string) => void;
  onParcelDetailsChange: (value: string) => void;
  onParcelContentChange: (value: string) => void;
  onParcelValueChange: (value: string) => void;
  onChargeChange: (value: string) => void;
  onCallSenderChange: (value: boolean) => void;
  onPaymentResponsibilityChange: (value: MobilePaymentResponsibility) => void;
};

export function ParcelBookingFields({
  branchOptions,
  locationOptions,
  userBranchId,
  destinationBranchId,
  pickupLocationId,
  parcelDetails,
  parcelContent,
  parcelValue,
  charge,
  senderPartialPayment,
  onSenderPartialPaymentChange,
  exemption,
  chargeAgent,
  callSender,
  homeDeliveryRequested,
  onHomeDeliveryChange,
  paymentResponsibility,
  printSticker,
  stickerCopies,
  onPrintStickerChange,
  onStickerCopiesChange,
  isLoadingBranches,
  isLoadingLocations,
  onDestinationChange,
  onPickupLocationChange,
  onParcelDetailsChange,
  onParcelContentChange,
  onParcelValueChange,
  onChargeChange,
  onCallSenderChange,
  onPaymentResponsibilityChange,
}: ParcelBookingFieldsProps) {
  const { theme } = useAppearance();
  const destinationOptions = branchOptions.reduce<Array<{ value: string; label: string }>>(
    (options, branch) => {
      if (branch.id !== userBranchId && branch.type !== BranchType.HEADOFFICE) {
        options.push({ value: branch.id, label: branch.name });
      }
      return options;
    },
    [],
  );
  const locationSelectOptions = locationOptions.map((location) => ({
    value: location.id,
    label: location.name,
  }));

  return (
    <>
      <AppCard>
        <Text style={[mobileTextStyles.headline, { color: theme.colors.text }]}>
          Destination & Location
        </Text>
        <AppSelectField
          label="Destination Branch"
          value={destinationBranchId}
          onValueChange={onDestinationChange}
          options={destinationOptions}
          placeholder="Select destination"
          searchPlaceholder="Search branch..."
          loading={isLoadingBranches}
        />
        <AppSelectField
          label="Pickup Location"
          value={pickupLocationId}
          onValueChange={onPickupLocationChange}
          options={locationSelectOptions}
          placeholder={destinationBranchId ? 'Select pickup location' : 'Select a branch first'}
          searchPlaceholder="Search location..."
          disabled={!destinationBranchId}
          loading={isLoadingLocations}
        />
      </AppCard>

      <AppCard>
        <Text style={[mobileTextStyles.headline, { color: theme.colors.text }]}>Parcel</Text>
        <AppLabel>Parcel Details</AppLabel>
        <AppInput
          value={parcelDetails}
          onChangeText={onParcelDetailsChange}
          placeholder="e.g. Documents, 1 box"
        />
        <AppLabel>Parcel Content</AppLabel>
        <AppInput
          value={parcelContent}
          onChangeText={onParcelContentChange}
          placeholder="e.g. Clothes and shoes"
        />
        <AppLabel>Parcel Value (GHS, optional)</AppLabel>
        <AppInput
          value={parcelValue}
          onChangeText={onParcelValueChange}
          placeholder="0.00"
          keyboardType="decimal-pad"
        />
        <ParcelExemptionFields exemption={exemption} />
        {exemption.exemptionType == null ? (
          <>
            <AppLabel>Charge (GHS)</AppLabel>
            <AppInput
              value={charge}
              onChangeText={onChargeChange}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />
            <ParcelChargeAgentField {...chargeAgent} />
          </>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <AppLabel>CS — Call Sender before deliver to Receiver</AppLabel>
            <Text style={[mobileTextStyles.footnote, { color: theme.colors.textSubtle }]}>
              The receiver name and number remain on the parcel sticker.
            </Text>
          </View>
          <Switch value={callSender} onValueChange={onCallSenderChange} />
        </View>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <AppLabel>Home delivery</AppLabel>
          <Switch
            accessibilityLabel="Home delivery"
            value={homeDeliveryRequested}
            onValueChange={onHomeDeliveryChange}
          />
        </View>
        {exemption.exemptionType == null ? (
          <AppSelectField
            label="Payment Responsibility"
            value={String(paymentResponsibility)}
            onValueChange={(value) =>
              onPaymentResponsibilityChange(Number(value) as MobilePaymentResponsibility)
            }
            options={PAYMENT_RESPONSIBILITY_OPTIONS}
            placeholder="Select who pays"
          />
        ) : null}
        {exemption.exemptionType == null &&
        paymentResponsibility === PaymentResponsibility.SPLIT ? (
          <>
            <AppLabel>Sender portion (GHS)</AppLabel>
            <AppInput
              value={senderPartialPayment}
              onChangeText={onSenderPartialPaymentChange}
              keyboardType="decimal-pad"
              placeholder="0.00"
            />
          </>
        ) : null}
        {exemption.exemptionType != null ||
        paymentResponsibility === PaymentResponsibility.RECIPIENT ? (
          <StickerPrintChoice
            value={printSticker}
            onChange={onPrintStickerChange}
            copies={stickerCopies}
            onCopiesChange={onStickerCopiesChange}
          />
        ) : (
          <Text style={[mobileTextStyles.footnote, { color: theme.colors.textSubtle }]}>
            Sender payment and receipt printing are completed at Sender Cashier Payments.
          </Text>
        )}
      </AppCard>
    </>
  );
}
