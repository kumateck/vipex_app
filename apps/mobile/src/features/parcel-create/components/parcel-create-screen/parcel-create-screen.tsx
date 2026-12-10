import { useLocalSearchParams } from '@mobile/navigation/router-compat';
import { AppText, Button, EmptyState, Screen } from '@mobile/components/ui/v2';
import { PaymentResponsibility } from '@mobile/constants/payment';
import { CustomerLookupCard } from '../../customer-lookup-card';
import { ParcelCreateHeader } from '../parcel-create-header';
import {
  getInitialMobilePaymentResponsibility,
  type MobilePaymentResponsibility,
} from '../../mobile-parcel-payment-plan';
import { useParcelCreateWorkflow } from '../../hooks';
import { ParcelBookingFields } from './parcel-booking-fields';
import { StickerRetryActions } from './sticker-retry-actions';

export function ParcelCreateScreen() {
  return <ParcelCreateBookingScreen />;
}

export function ParcelCreateBookingScreen({
  nonIndividualSender = false,
}: {
  nonIndividualSender?: boolean;
}) {
  const { payment } = useLocalSearchParams<{ payment?: string }>();
  const initialPaymentResponsibility = getInitialMobilePaymentResponsibility(payment);
  return (
    <ParcelCreateForm
      key={initialPaymentResponsibility}
      nonIndividualSender={nonIndividualSender}
      initialPaymentResponsibility={initialPaymentResponsibility}
    />
  );
}
function ParcelCreateForm({
  initialPaymentResponsibility,
  nonIndividualSender,
}: {
  initialPaymentResponsibility: MobilePaymentResponsibility;
  nonIndividualSender: boolean;
}) {
  const {
    canCreate,
    isHeadOffice,
    userBranchId,
    sender,
    receiver,
    destinationBranchId,
    setDestinationBranchId,
    pickupLocationId,
    setPickupLocationId,
    parcelDetails,
    setParcelDetails,
    parcelContent,
    setParcelContent,
    parcelValue,
    setParcelValue,
    charge,
    setCharge,
    senderPartialPayment,
    setSenderPartialPayment,
    callSender,
    homeDeliveryRequested,
    setHomeDeliveryRequested,
    setCallSender,
    paymentResponsibility,
    setPaymentResponsibility,
    branchOptions,
    isLoadingBranches,
    locationOptions,
    isLoadingLocations,
    pickupLocationError,
    locationsFailed,
    retryLocations,
    isSubmitting,
    printSticker,
    setPrintSticker,
    stickerCopies,
    setStickerCopies,
    stickerPrint,
    handleSubmit,
    chargeAgent,
    exemption,
  } = useParcelCreateWorkflow(initialPaymentResponsibility, nonIndividualSender);
  if (!canCreate || isHeadOffice) {
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title={isHeadOffice ? 'Not available' : 'Access Denied'}
          message={
            isHeadOffice
              ? 'Head office users cannot create parcel bookings.'
              : 'You do not have permission to create parcel bookings.'
          }
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ParcelCreateHeader
        paymentResponsibility={paymentResponsibility}
        nonIndividualSender={nonIndividualSender}
      />
      <CustomerLookupCard title="Sender" lookup={sender} />
      <CustomerLookupCard title="Recipient" lookup={receiver} />
      <ParcelBookingFields
        branchOptions={branchOptions}
        locationOptions={locationOptions}
        userBranchId={userBranchId}
        destinationBranchId={destinationBranchId}
        pickupLocationId={pickupLocationId}
        parcelDetails={parcelDetails}
        parcelContent={parcelContent}
        parcelValue={parcelValue}
        charge={charge}
        senderPartialPayment={senderPartialPayment}
        onSenderPartialPaymentChange={setSenderPartialPayment}
        chargeAgent={chargeAgent}
        exemption={exemption}
        callSender={callSender}
        homeDeliveryRequested={homeDeliveryRequested}
        onHomeDeliveryChange={setHomeDeliveryRequested}
        paymentResponsibility={paymentResponsibility}
        printSticker={printSticker}
        stickerCopies={stickerCopies}
        onPrintStickerChange={setPrintSticker}
        onStickerCopiesChange={setStickerCopies}
        isLoadingBranches={isLoadingBranches}
        isLoadingLocations={isLoadingLocations}
        onDestinationChange={(value) => {
          setDestinationBranchId(value);
          setPickupLocationId('');
        }}
        onPickupLocationChange={setPickupLocationId}
        onParcelDetailsChange={setParcelDetails}
        onParcelContentChange={setParcelContent}
        onParcelValueChange={setParcelValue}
        onChargeChange={setCharge}
        onCallSenderChange={setCallSender}
        onPaymentResponsibilityChange={(value) => {
          setPaymentResponsibility(value);
          if (value !== PaymentResponsibility.RECIPIENT) setPrintSticker(false);
        }}
      />
      {destinationBranchId && pickupLocationError ? (
        <AppText variant="footnote" weight="600" tone="muted">
          {pickupLocationError}
        </AppText>
      ) : null}
      {locationsFailed ? (
        <Button title="Retry pickup locations" variant="ghost" onPress={retryLocations} />
      ) : null}
      <Button
        title={
          isSubmitting
            ? 'Creating...'
            : exemption.exemptionType != null
              ? 'Create Exempt Booking'
              : paymentResponsibility === PaymentResponsibility.SENDER
                ? 'Create Paid Booking'
                : paymentResponsibility === PaymentResponsibility.SPLIT
                  ? 'Create Partial Payment Booking'
                  : 'Create TobePaid Booking'
        }
        onPress={() => void handleSubmit()}
        disabled={
          isSubmitting ||
          Boolean(pickupLocationError) ||
          (nonIndividualSender && !sender.customerId)
        }
        loading={isSubmitting}
      />
      <StickerRetryActions
        pendingSticker={stickerPrint.pendingSticker}
        pendingLog={stickerPrint.pendingLog}
        onRetryPrint={() => void stickerPrint.retry()}
        onRetryLog={() => void stickerPrint.retryLog()}
      />
    </Screen>
  );
}
