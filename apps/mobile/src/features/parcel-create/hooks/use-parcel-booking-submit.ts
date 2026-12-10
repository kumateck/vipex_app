import { useBookingRequest } from '@/shared/shipments/use-booking-request';
import type { CreateBookingWithParcelsInput } from '@mobile/types/booking';
import { isNonIndividualCustomerType } from '@/shared/customers/customer-types';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';

import { ParcelStatus } from '@mobile/constants/parcel-status';
import { PaymentResponsibility } from '@mobile/constants/payment';
import { mobileApiPost } from '@mobile/lib/api';
import { createBookingWithParcels } from '@mobile/features/parcel-create/services/booking-api';
import {
  createCustomer,
  findCustomersByTelephone,
} from '@mobile/features/customers/services/customers-api';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import { hapticError, hapticSuccess } from '@mobile/lib/haptics';
import { isTenDigitPhone } from '../use-customer-lookup';
import { resolveBookingCustomer } from '../resolve-booking-customer';
import { buildMobileParcelPaymentPlan } from '../mobile-parcel-payment-plan';
import type { MobileSticker } from '../services';

import { parseAmount } from '../utils';

import type { ParcelCreateSubmitState } from './use-parcel-create-workflow';
export function useParcelBookingSubmit({
  nonIndividualSender,
  session,
  withAuth,
  companyId,
  userBranchId,
  sender,
  receiver,
  destinationBranchId,
  exemption,
  isExempt,
  parcelDetails,
  parcelContent,
  parcelValue,
  charge,
  senderPartialPayment,
  chargeAgentUserId,
  chargeAgents,
  callSender,
  homeDeliveryRequested,
  paymentResponsibility,
  branchOptions,
  locationOptions,
  pickupLocationId,
  pickupLocationError,
  isSubmitting,
  setIsSubmitting,
  printSticker,
  stickerCopies,
  stickerPrint,
  resetForm,
}: ParcelCreateSubmitState) {
  const bookingRequest = useBookingRequest();
  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!companyId || !userBranchId)
      return notifyError('Missing context', 'Your company or branch is missing.');
    if (
      nonIndividualSender &&
      (!sender.customerId || !isNonIndividualCustomerType(sender.customerType))
    )
      return notifyError('Sender required', 'Select an eligible sender from Customer Management.');
    if (!isExempt && !chargeAgents.options.some((agent) => agent.value === chargeAgentUserId))
      return notifyError('Charge agent required', 'Select the agent who charged the parcel.');
    if (!isTenDigitPhone(sender.telephone))
      return notifyError('Sender required', 'Enter the sender telephone.');
    if (sender.telephone2 && !isTenDigitPhone(sender.telephone2))
      return notifyError('Invalid sender number', 'Telephone 2 must have 10 digits.');
    if (!isTenDigitPhone(receiver.telephone))
      return notifyError('Receiver required', 'Enter the receiver telephone.');
    if (receiver.telephone2 && !isTenDigitPhone(receiver.telephone2))
      return notifyError('Invalid receiver number', 'Telephone 2 must have 10 digits.');
    if (!destinationBranchId)
      return notifyError('Destination required', 'Select a destination branch.');
    if (pickupLocationError) return notifyError('Pickup location required', pickupLocationError);
    if (!parcelDetails.trim())
      return notifyError('Parcel details required', 'Describe the parcel.');
    if (!parcelContent.trim())
      return notifyError('Parcel content required', 'Describe the parcel content.');
    if (exemption.exemptionType === 5 && !exemption.relatedStaffId)
      return notifyError(
        'Receiving staff required',
        'Select the staff member receiving this parcel.',
      );
    const chargeAmount = isExempt ? 0 : parseAmount(charge);
    if (chargeAmount === null || (!isExempt && chargeAmount <= 0))
      return notifyError('Invalid charge', 'Enter a valid charge amount.');
    const partial = parseAmount(senderPartialPayment);
    if (
      !isExempt &&
      paymentResponsibility === PaymentResponsibility.SPLIT &&
      (partial === null ||
        Math.round(partial * 100) < 1 ||
        Math.round(partial * 100) >= Math.round(chargeAmount * 100))
    ) {
      return notifyError(
        'Invalid partial payment',
        'Enter a sender amount above zero and below the total charge.',
      );
    }
    const valueAmount = parseAmount(parcelValue) ?? 0;
    const copies = Number(stickerCopies);
    if (
      printSticker &&
      paymentResponsibility === PaymentResponsibility.RECIPIENT &&
      (!Number.isSafeInteger(copies) || copies < 1)
    )
      return notifyError(
        'Invalid sticker copies',
        'Enter a positive whole number of sticker copies.',
      );

    setIsSubmitting(true);
    try {
      const customerDependencies = {
        find: (telephone: string) =>
          withAuth((token) => findCustomersByTelephone(token, { telephone })),
        create: (input: { fullname: string; telephone: string; telephone2: string | null }) =>
          withAuth((token) => createCustomer(token, input)),
      };
      const [senderId, receiverId] = await Promise.all([
        nonIndividualSender
          ? sender.customerId
          : resolveBookingCustomer(sender, 'Sender', customerDependencies),
        resolveBookingCustomer(receiver, 'Recipient', customerDependencies),
      ]);
      const booking: CreateBookingWithParcelsInput = {
        senderId,
        nonIndividualSender: nonIndividualSender || undefined,
        status: ParcelStatus.CREATED,
        deferSenderCashierCompletion:
          !isExempt && !(printSticker && paymentResponsibility === PaymentResponsibility.RECIPIENT),
        completeToBePaid:
          !isExempt && printSticker && paymentResponsibility === PaymentResponsibility.RECIPIENT,
        parcels: [
          {
            destinationId: destinationBranchId,
            pickupLocationId,
            receiverId,
            status: ParcelStatus.CREATED,
            parcelDetails: parcelDetails.trim(),
            parcelContent: parcelContent.trim(),
            parcelValueCedis: valueAmount,
            chargeCedis: chargeAmount,
            chargeAgentUserId: isExempt ? null : chargeAgentUserId,
            relatedStaffId: exemption.relatedStaffId || null,
            callSender,
            homeDeliveryRequested,
            ...buildMobileParcelPaymentPlan(
              isExempt ? PaymentResponsibility.SENDER : paymentResponsibility,
              chargeAmount,
              partial ?? 0,
            ),
          },
        ],
      };
      const request = await bookingRequest.identify(booking, () =>
        withAuth(async (token) => {
          const { requestId } = await mobileApiPost<{ requestId: string }>({
            path: '/shipments/bookings/request-id',
            token,
            body: {},
          });
          return requestId;
        }),
      );
      const response = await withAuth((token) => createBookingWithParcels(token, request));
      const created = response.parcels[0];
      let printCompleted = true;
      if (printSticker && created) {
        const sticker: MobileSticker = {
          bookingCode: created.bookingCode,
          trackingCode: created.trackingCode,
          senderName: sender.fullname,
          senderPhone: [sender.telephone, sender.telephone2].filter(Boolean).join(' / '),
          receiverName: receiver.fullname,
          receiverPhone: [receiver.telephone, receiver.telephone2].filter(Boolean).join(' / '),
          destinationBranch:
            branchOptions.find((branch) => branch.id === destinationBranchId)?.name ?? '-',
          destinationLocation:
            locationOptions.find((location) => location.id === pickupLocationId)?.name ?? '-',
          parcelDetails: parcelDetails.trim(),
          amountCedis: paymentResponsibility === PaymentResponsibility.RECIPIENT ? chargeAmount : 0,
          callSender,
          homeDeliveryRequested,
          sourceBranch:
            session.user?.branch?.name ??
            branchOptions.find((branch) => branch.id === userBranchId)?.name,
          copies,
        };
        printCompleted = await stickerPrint.print(sticker);
      }
      if (printCompleted)
        notifySuccess(
          isExempt
            ? `Exempt booking ${created?.bookingCode ?? response.bookingId} created. No charges apply.`
            : printSticker
              ? `Booking ${created?.bookingCode ?? response.bookingId} completed in the cashier session.`
              : `Booking ${created?.bookingCode ?? response.bookingId} queued for Sender Cashier Payments.`,
          printSticker ? 'To-be-paid parcel completed' : 'Parcel queued for sender cashier',
        );
      void hapticSuccess();
      bookingRequest.reset();
      resetForm();
    } catch (error) {
      notifyError(
        'Failed to create parcel',
        getMobileErrorMessage(error, '') || 'Please try again',
      );
      void hapticError();
    } finally {
      setIsSubmitting(false);
    }
  };
  return handleSubmit;
}
