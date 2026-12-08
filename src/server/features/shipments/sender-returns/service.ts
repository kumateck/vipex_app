import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db/config';
import { auditLogs, customers, parcelReturnHandovers, parcels, ParcelStatus } from '@/db/schemas';
import { BadRequest, Conflict, NotFound } from '@/server/utils/http-error';
import { isChargeExemptCustomerType } from '@/shared/customers/customer-types';
import { isHandoverSignature } from '@/shared/shipments/handover-signature';
import { MAX_RETURN_CHARGE_PSW } from '@/shared/shipments/sender-return';
import type { DbExecutor } from '../parcel-repositories/parcel-repository.types';
import { getOpenReconciliationCaseBlockingDeliveryRepo } from '../parcel-reconciliation-cases.repository';
import { collectSenderReturnPayment, getSenderReturnPrincipal } from './collection-payment';
import { paidPrincipal } from './repository';

type Scope = { companyId: string; branchId: string; actorId: string };

async function lockReturn(scope: Scope, parcelId: string, tx: DbExecutor) {
  // Lock first. The payment total is read by a separate statement after this lock is acquired.
  const [parcel] = await tx
    .select()
    .from(parcels)
    .where(
      and(
        eq(parcels.companyId, scope.companyId),
        eq(parcels.sourceId, scope.branchId),
        eq(parcels.id, parcelId),
        eq(parcels.isDeleted, false),
      ),
    )
    .for('update');
  if (
    !parcel?.returnTag ||
    ![ParcelStatus.RETURN_TO_SOURCE, ParcelStatus.RETURNED_TO_SENDER].includes(parcel.status)
  ) {
    throw NotFound('Return parcel not found at this source branch');
  }
  return parcel;
}

export function receiveSenderReturn(
  scope: Scope,
  parcelId: string,
  returnTag: string,
  additionalReturnChargePsw = 0,
) {
  return db.transaction(async (tx) => {
    const parcel = await lockReturn(scope, parcelId, tx);
    if (parcel.returnTag !== returnTag.trim().toUpperCase())
      throw BadRequest('Scan or enter this parcel’s return tag');
    if (parcel.status !== ParcelStatus.RETURN_TO_SOURCE)
      throw Conflict('This return was already delivered to the sender');
    if (!Number.isInteger(additionalReturnChargePsw) || additionalReturnChargePsw < 0)
      throw BadRequest('Enter a valid additional return charge');
    const [arrival] = await tx
      .insert(parcelReturnHandovers)
      .values({ parcelId, arrivedBy: scope.actorId })
      .onConflictDoNothing()
      .returning({ arrivedAt: parcelReturnHandovers.arrivedAt });
    if (!arrival) return { id: parcelId, alreadyReceived: true };

    const returnFeePsw = parcel.returnChargePsw + additionalReturnChargePsw;
    if (additionalReturnChargePsw > 0) {
      if (isChargeExemptCustomerType(parcel.chargeExemptCustomerType))
        throw BadRequest('This parcel is exempt from return charges');
      if (returnFeePsw > MAX_RETURN_CHARGE_PSW)
        throw BadRequest('The total return charge cannot exceed GHS 99,999,999.99');
      await tx
        .update(parcels)
        .set({ returnChargePsw: returnFeePsw, updatedAt: new Date() })
        .where(eq(parcels.id, parcelId));
    }
    await tx.insert(auditLogs).values({
      companyId: scope.companyId,
      actorUserId: scope.actorId,
      entityType: 'parcel',
      entityId: parcelId,
      action: 'PARCEL_RETURN_RECEIVED_AT_SOURCE',
      message: 'Returned parcel received at its source branch',
      metadata: {
        sourceId: scope.branchId,
        returnTag: parcel.returnTag,
        previousReturnChargePsw: parcel.returnChargePsw,
        additionalReturnChargePsw,
        returnFeePsw,
      },
    });
    return { id: parcelId, alreadyReceived: false };
  });
}

export async function deliverReturnToSender(
  scope: Scope,
  input: {
    parcelId: string;
    senderId: string;
    signatureImage: string;
    senderIdentityVerified: true;
    view: 'pickup' | 'cashier';
    principalPsw: number;
    returnFeePsw: number;
  },
) {
  if (!input.senderIdentityVerified) throw BadRequest('Verify the original sender’s identity');
  if (!isHandoverSignature(input.signatureImage, true))
    throw BadRequest('Capture the original sender’s signature');
  return db.transaction(async (tx) => {
    const { parcelId } = input;
    const parcel = await lockReturn(scope, parcelId, tx);
    const [arrival] = await tx
      .select({
        arrivedAt: parcelReturnHandovers.arrivedAt,
        deliveredAt: parcelReturnHandovers.deliveredAt,
      })
      .from(parcelReturnHandovers)
      .where(eq(parcelReturnHandovers.parcelId, parcelId));
    if (parcel.status === ParcelStatus.RETURNED_TO_SENDER && arrival?.deliveredAt) {
      return { id: parcelId, alreadyDelivered: true };
    }
    if (!arrival || parcel.status !== ParcelStatus.RETURN_TO_SOURCE)
      throw Conflict('Receive the return at source before handover');
    if (parcel.senderId !== input.senderId)
      throw Conflict('The sender changed. Reopen the return and capture a fresh signature.');
    const [sender] = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(
        and(
          eq(customers.id, parcel.senderId),
          eq(customers.companyId, scope.companyId),
          eq(customers.isDeleted, false),
        ),
      );
    if (!sender) throw Conflict('The original sender record is unavailable');
    if (await getOpenReconciliationCaseBlockingDeliveryRepo(parcelId, tx))
      throw Conflict('Resolve the open parcel reconciliation case before handover');

    const [balance] = await tx
      .select({ paidPrincipalPsw: paidPrincipal.mapWith(Number) })
      .from(parcels)
      .where(eq(parcels.id, parcelId));
    const principalPsw = await getSenderReturnPrincipal(
      { ...parcel, paidPrincipalPsw: balance!.paidPrincipalPsw },
      tx,
    );
    const returnFeePsw = parcel.returnChargePsw;
    if (input.principalPsw !== principalPsw || input.returnFeePsw !== returnFeePsw)
      throw Conflict('The amount due changed. Reopen the return and check the amounts.');
    const requiresCashier = principalPsw + returnFeePsw > 0;
    if (requiresCashier !== (input.view === 'cashier'))
      throw Conflict(
        requiresCashier
          ? 'Receiver Cashier must collect the outstanding charges'
          : 'Use Waiting for Pickup for this return',
      );
    const payments = requiresCashier
      ? await collectSenderReturnPayment(parcel, scope.actorId, principalPsw, returnFeePsw, tx)
      : { cashierSessionId: null, principalPaymentId: null, returnPaymentId: null };

    const deliveredAt = new Date();
    await tx
      .update(parcelReturnHandovers)
      .set({
        deliveredAt,
        deliveredBy: scope.actorId,
        senderId: sender.id,
        signatureImage: input.signatureImage,
        ...payments,
      })
      .where(
        and(
          eq(parcelReturnHandovers.parcelId, parcelId),
          isNull(parcelReturnHandovers.deliveredAt),
        ),
      );
    await tx
      .update(parcels)
      .set({
        status: ParcelStatus.RETURNED_TO_SENDER,
        confirmedAt: deliveredAt,
        confirmedBy: scope.actorId,
        updatedAt: deliveredAt,
      })
      .where(eq(parcels.id, parcelId));
    await tx.insert(auditLogs).values({
      companyId: scope.companyId,
      actorUserId: scope.actorId,
      entityType: 'parcel',
      entityId: parcelId,
      action: 'PARCEL_UPDATED',
      message: 'Returned parcel delivered to the original sender',
      metadata: {
        patch: { status: ParcelStatus.RETURNED_TO_SENDER },
        previous: { status: ParcelStatus.RETURN_TO_SOURCE },
        senderId: sender.id,
        returnTag: parcel.returnTag,
        sourceId: scope.branchId,
        arrivedAt: arrival.arrivedAt,
        signatureCaptured: true,
        senderIdentityVerified: input.senderIdentityVerified,
        principalPsw,
        returnFeePsw,
        ...payments,
      },
    });
    return { id: parcelId, alreadyDelivered: false };
  });
}
