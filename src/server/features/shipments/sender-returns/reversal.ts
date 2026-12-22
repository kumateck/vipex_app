import { and, eq, isNotNull } from 'drizzle-orm';
import { db } from '@/db/config';
import { auditLogs, parcelReturnHandovers, parcels, ParcelStatus } from '@/db/schemas';
import { Conflict } from '@/server/utils/http-error';
import { listAllPaymentsForParcelRepo, softVoidPaymentsByIdsRepo } from '../../payments/repository';
import { getRestoredToBePaidPsw } from '../parcel-delivery-reversal.utils';

/**
 * Undoes a mistaken handover to the original sender. The parcel goes back to the source branch's
 * awaiting-handover queue: its arrival, return tag and return charge are kept, and the payments
 * collected at that handover are voided so they are due again.
 * Returns null when the parcel is not a return delivered from this source branch.
 */
export function reverseSenderReturnDelivery(input: {
  parcelId: string;
  companyId: string;
  branchId: string;
  actorUserId: string;
  reason: string;
}) {
  return db.transaction(async (tx) => {
    const [parcel] = await tx
      .select({
        id: parcels.id,
        bookingCode: parcels.bookingCode,
        returnTag: parcels.returnTag,
        chargePsw: parcels.chargePsw,
        plannedToBePaidPsw: parcels.plannedToBePaidPsw,
        confirmedAt: parcels.confirmedAt,
        confirmedBy: parcels.confirmedBy,
      })
      .from(parcels)
      .where(
        and(
          eq(parcels.id, input.parcelId),
          eq(parcels.companyId, input.companyId),
          eq(parcels.sourceId, input.branchId),
          eq(parcels.status, ParcelStatus.RETURNED_TO_SENDER),
          isNotNull(parcels.returnTag),
          eq(parcels.isDeleted, false),
        ),
      )
      .for('update');
    if (!parcel) return null;

    const [handover] = await tx
      .select()
      .from(parcelReturnHandovers)
      .where(eq(parcelReturnHandovers.parcelId, parcel.id));
    if (!handover?.deliveredAt)
      throw Conflict('This return has no recorded sender handover; review before reversing');

    const paymentRows = await listAllPaymentsForParcelRepo(parcel.id, tx);
    const handoverPaymentIds = [handover.principalPaymentId, handover.returnPaymentId].filter(
      (id): id is string => id !== null,
    );
    const activePaymentIds = paymentRows
      .filter((payment) => handoverPaymentIds.includes(payment.id) && !payment.voidedAt)
      .map((payment) => payment.id);
    const voidedPaymentCount = await softVoidPaymentsByIdsRepo(
      activePaymentIds,
      input.actorUserId,
      `Delivery confirmation reversed: ${input.reason}`,
      tx,
    );
    if (voidedPaymentCount !== activePaymentIds.length)
      throw Conflict('Payments changed while reversing delivery; reload and try again');
    // Only a collected principal changed the stored balance; credit parcels keep theirs.
    const plannedToBePaidPsw = handover.principalPaymentId
      ? getRestoredToBePaidPsw(parcel.chargePsw, paymentRows, activePaymentIds)
      : parcel.plannedToBePaidPsw;

    await tx
      .update(parcelReturnHandovers)
      .set({
        deliveredAt: null,
        deliveredBy: null,
        senderId: null,
        signatureImage: null,
        cashierSessionId: null,
        principalPaymentId: null,
        returnPaymentId: null,
      })
      .where(eq(parcelReturnHandovers.parcelId, parcel.id));
    await tx
      .update(parcels)
      .set({
        status: ParcelStatus.RETURN_TO_SOURCE,
        confirmedAt: null,
        confirmedBy: null,
        plannedToBePaidPsw,
        updatedAt: new Date(),
      })
      .where(eq(parcels.id, parcel.id));
    await tx.insert(auditLogs).values({
      companyId: input.companyId,
      actorUserId: input.actorUserId,
      entityType: 'parcel',
      entityId: parcel.id,
      action: 'PARCEL_DELIVERY_REVERSED',
      message: `Handover to the original sender reversed for ${parcel.bookingCode}`,
      metadata: {
        reason: input.reason,
        branchId: input.branchId,
        returnTag: parcel.returnTag,
        previousStatus: ParcelStatus.RETURNED_TO_SENDER,
        restoredStatus: ParcelStatus.RETURN_TO_SOURCE,
        previousConfirmedAt: parcel.confirmedAt?.toISOString(),
        previousConfirmedBy: parcel.confirmedBy,
        // The handover row is reused by the next delivery, so its evidence is kept here.
        previousHandover: { ...handover, deliveredAt: handover.deliveredAt.toISOString() },
        voidedPaymentCount,
        previousToBePaidPsw: parcel.plannedToBePaidPsw,
        restoredToBePaidPsw: plannedToBePaidPsw,
      },
    });
    return {
      id: parcel.id,
      status: ParcelStatus.RETURN_TO_SOURCE,
      voidedPaymentCount,
      plannedToBePaidPsw,
    };
  });
}
