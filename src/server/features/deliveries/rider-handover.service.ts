import { eq } from 'drizzle-orm';
import { branches, parcels } from '@/db/schemas';
import { db } from '@/db/config';
import { ParcelStatus, PaymentMethod } from '@/db/schemas/enums';
import { getParcelRepo, updateParcelRepo } from '@/server/features/shipments/parcels.repository';
import { BadRequest, Conflict, NotFound } from '@/server/utils/http-error';
import { toPesewas } from '@/server/utils/gh-money';
import { getDeliveryByParcelRepo, updateDeliveryRepo } from './repository';
import { hasPendingDeliveryChangeRequestRepo } from './delivery-change-request.repository';
import { getParcelPaymentSettlement } from '@/server/features/shipments/parcel-payment-settlement';
import { assertNoOpenParcelReconciliationCaseForDelivery } from '@/server/features/shipments/parcel-delivery-reconciliation-guard';
import { assertReceiverOtpVerifiedSvc } from '../parcel-receiver-otp/service';
import { expireRiderHandoverOtpsRepo } from '../parcel-receiver-otp/repository';
import { validateRiderSecondReceiver, auditRiderSecondReceiver } from './rider-second-receiver';

export type RiderHandoverInput = {
  parcelId: string;
  riderUserId: string;
  signatureImage: string;
  /** Required only when the destination branch requires pickup OTP. */
  receiverOtpVerificationToken?: string | null;
  principalAmountCedis?: number | string | null;
  deliveryFeeAmountCedis?: number | string | null;
  secondReceiverId?: string | null;
  handoverTarget?: 'main' | 'second';
  cardId?: string | null;
  cardNumber?: string | null;
  secondCardId?: string | null;
  secondCardNumber?: string | null;
};

function hasPositiveAmount(value: number | string | null | undefined) {
  return value !== null && value !== undefined && Number(value) > 0;
}

export async function doorToDoorRiderGivenToCustomerSvc(input: RiderHandoverInput) {
  return db.transaction(async (tx) => {
    await tx
      .select({ id: parcels.id })
      .from(parcels)
      .where(eq(parcels.id, input.parcelId))
      .for('update');
    const parcel = await getParcelRepo(input.parcelId, tx);
    if (!parcel) throw NotFound('Parcel not found');
    if (parcel.status !== ParcelStatus.DISPATCHED) {
      throw Conflict('Parcel is not dispatched');
    }
    await assertNoOpenParcelReconciliationCaseForDelivery(input.parcelId, tx);

    const delivery = await getDeliveryByParcelRepo(input.parcelId, tx);
    if (!delivery) throw NotFound('Delivery not found');
    if (delivery.riderUserId !== input.riderUserId) {
      throw Conflict('Parcel is not assigned to this rider');
    }
    if (await hasPendingDeliveryChangeRequestRepo(delivery.id, tx)) {
      throw Conflict('Delivery address and fee change request is awaiting review');
    }
    const target = input.handoverTarget ?? 'main';
    const secondReceiver = await validateRiderSecondReceiver(
      tx,
      parcel,
      input.secondReceiverId,
      target,
    );
    // Doorstep handover follows the destination branch's pickup OTP setting, like office pickup.
    const [branch] = await tx
      .select({ requirePickupOtp: branches.requirePickupOtp })
      .from(branches)
      .where(eq(branches.id, parcel.destinationId));
    const otpRequired = branch?.requirePickupOtp ?? true;
    if (otpRequired) {
      if (!input.receiverOtpVerificationToken)
        throw BadRequest('Verify the receiver OTP before handover');
      await assertReceiverOtpVerifiedSvc(
        {
          parcelId: input.parcelId,
          targetReceiver: target,
          verificationToken: input.receiverOtpVerificationToken,
          deliveryRiderId: input.riderUserId,
        },
        tx,
      );
    }
    const secondReceiverChanged = Boolean(
      secondReceiver && secondReceiver.id !== parcel.secondReceiverId,
    );

    const signatureImage = input.signatureImage.trim();
    if (!signatureImage) throw BadRequest('Signature is required');

    const collectPrincipal = hasPositiveAmount(input.principalAmountCedis);
    const collectDeliveryFee = hasPositiveAmount(input.deliveryFeeAmountCedis);
    const principalCollectedPsw = collectPrincipal
      ? Number(toPesewas(input.principalAmountCedis!))
      : 0;
    const deliveryFeeCollectedPsw = collectDeliveryFee
      ? Number(toPesewas(input.deliveryFeeAmountCedis!))
      : 0;
    const settlement = await getParcelPaymentSettlement(input.parcelId, tx);
    const outstandingPrincipalPsw =
      parcel.method === PaymentMethod.CREDIT
        ? 0
        : Math.max(Number(parcel.plannedToBePaidPsw ?? 0) - settlement.paidPrincipalPsw, 0);
    const outstandingDeliveryFeePsw = Math.max(
      settlement.requiredDeliveryFeePsw - settlement.paidDeliveryFeePsw,
      0,
    );
    if (principalCollectedPsw > outstandingPrincipalPsw) {
      throw BadRequest(
        `Rider collection exceeds the outstanding to-be-paid amount of ${(outstandingPrincipalPsw / 100).toFixed(2)} GHS`,
      );
    }
    if (deliveryFeeCollectedPsw > outstandingDeliveryFeePsw) {
      throw BadRequest(
        `Rider collection exceeds the outstanding delivery fee of ${(outstandingDeliveryFeePsw / 100).toFixed(2)} GHS`,
      );
    }

    const completedAt = new Date();
    await updateParcelRepo(
      input.parcelId,
      {
        status: ParcelStatus.RIDER_GIVEN_PARCEL_TO_CUSTOMER,
        secondReceiverId: input.secondReceiverId ?? parcel.secondReceiverId,
        cardId: input.cardId ?? parcel.cardId,
        cardNumber: input.cardNumber ?? parcel.cardNumber,
        secondCardId: input.secondCardId ?? (secondReceiverChanged ? null : parcel.secondCardId),
        secondCardNumber:
          input.secondCardNumber ?? (secondReceiverChanged ? null : parcel.secondCardNumber),
        confirmedBy: input.riderUserId,
        confirmedAt: completedAt,
      },
      tx,
    );
    await updateDeliveryRepo(
      delivery.id,
      {
        status: 'RIDER_GIVEN_PARCEL_TO_CUSTOMER',
        signatureImage,
        riderCollectedPrincipalPsw: principalCollectedPsw,
        riderCollectedDeliveryFeePsw: deliveryFeeCollectedPsw,
        riderCollectionRecordedAt: completedAt,
        riderCompletedAt: completedAt,
        confirmedBy: input.riderUserId,
        confirmedAt: completedAt,
        updatedAt: completedAt,
      },
      tx,
    );

    if (otpRequired) await expireRiderHandoverOtpsRepo(input.parcelId, input.riderUserId, tx);
    await auditRiderSecondReceiver(tx, parcel, input.riderUserId, secondReceiver, target);
    return { id: delivery.id };
  });
}
