import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { auditLogs, customers, deliveries, parcels } from '@/db/schemas';
import { DeliveryMode, ParcelStatus } from '@/db/schemas/enums';
import { BadRequest, Conflict, NotFound } from '@/server/utils/http-error';
import { findCustomerNameByExactTelephoneRepo } from '../customers/repository';
import { expireSecondReceiverOtpsRepo } from '../parcel-receiver-otp/repository';
import { parcelBookingPhone } from '../shipments/parcel-booking-phone';
import { assertNoOpenParcelReconciliationCaseForDelivery } from '../shipments/parcel-delivery-reconciliation-guard';
import {
  assertNotMainReceiver,
  normalizeSecondReceiverInput,
} from '../shipments/parcel-second-receiver.rules';

export async function addRiderSecondReceiverSvc(input: {
  parcelId: string;
  companyId: string;
  riderUserId: string;
  fullname: string;
  telephone: string;
}) {
  const { parcelId, companyId, riderUserId } = input;
  const { fullname, telephone } = normalizeSecondReceiverInput(input);
  return db.transaction(async (tx) => {
    const [parcel] = await tx
      .select({
        bookingCode: parcels.bookingCode,
        status: parcels.status,
        receiverId: parcels.receiverId,
        mainPhone: parcelBookingPhone('receiver', customers.telephone),
        mainPhone2: parcelBookingPhone('receiver', customers.telephone2, 1),
        secondReceiverId: parcels.secondReceiverId,
        secondReceiverNameSnapshot: parcels.secondReceiverNameSnapshot,
        secondReceiverPhoneOverride: sql<
          string | null
        >`${parcels.bookingPhoneOverrides}->'secondReceiver'->>0`,
      })
      .from(parcels)
      .leftJoin(customers, eq(customers.id, parcels.receiverId))
      .where(
        and(
          eq(parcels.id, parcelId),
          eq(parcels.companyId, companyId),
          eq(parcels.isDeleted, false),
        ),
      )
      .for('update', { of: parcels });
    if (!parcel) throw NotFound('Assigned delivery not found');

    const [delivery] = await tx
      .select({ pendingChange: deliveries.changeRequestStatus })
      .from(deliveries)
      .where(
        and(
          eq(deliveries.parcelId, parcelId),
          eq(deliveries.riderUserId, riderUserId),
          eq(deliveries.mode, DeliveryMode.DOORSTEP),
          eq(deliveries.isDeleted, false),
        ),
      )
      .limit(1)
      .for('update');
    if (!delivery) throw NotFound('Assigned delivery not found');
    if (parcel.status !== ParcelStatus.DISPATCHED || delivery.pendingChange === 'PENDING') {
      throw Conflict('Delivery must be dispatched with no pending address or fee change');
    }
    await assertNoOpenParcelReconciliationCaseForDelivery(parcelId, tx);

    if (
      [parcel.mainPhone, parcel.mainPhone2].some((phone) => phone?.replace(/\D/g, '') === telephone)
    ) {
      throw Conflict('The main receiver cannot also be the second receiver');
    }
    const lookup = { companyId, telephone };
    let receiver = await findCustomerNameByExactTelephoneRepo(lookup, tx);
    if (parcel.secondReceiverId) {
      if (
        receiver?.id !== parcel.secondReceiverId ||
        (parcel.secondReceiverPhoneOverride ?? receiver.telephone) !== telephone
      ) {
        throw Conflict(
          'A second receiver is already assigned. Refresh the delivery to select them.',
        );
      }
      return {
        secondReceiverId: receiver.id,
        secondReceiverName: parcel.secondReceiverNameSnapshot?.trim() || receiver.fullname,
        secondReceiverPhone: telephone,
      };
    }

    if (!receiver) {
      const [created] = await tx
        .insert(customers)
        .values({ companyId, fullname, telephone, createdBy: riderUserId })
        .onConflictDoNothing()
        .returning({
          id: customers.id,
          fullname: customers.fullname,
          telephone: customers.telephone,
          telephone2: customers.telephone2,
        });
      receiver = created ?? (await findCustomerNameByExactTelephoneRepo(lookup, tx));
      if (!receiver) throw Conflict('Customer telephone is already in use. Try again.');
      if (created) {
        await tx.insert(auditLogs).values({
          companyId,
          actorUserId: riderUserId,
          entityType: 'customer',
          entityId: created.id,
          action: 'CUSTOMER_CREATED',
          message: 'Customer created while adding a second receiver for rider handover',
          metadata: { fullname, telephone },
        });
      }
    }
    assertNotMainReceiver(parcel, receiver.id);
    if (receiver.telephone !== telephone) {
      throw BadRequest('Enter the second receiver’s primary telephone to use it for handover');
    }
    const result = {
      secondReceiverId: receiver.id,
      secondReceiverName: receiver.fullname,
      secondReceiverPhone: telephone,
    };
    const now = new Date();
    await tx
      .update(parcels)
      .set({
        secondReceiverId: receiver.id,
        secondReceiverNameSnapshot: receiver.fullname,
        secondCardId: null,
        secondCardNumber: null,
        updatedAt: now,
      })
      .where(eq(parcels.id, parcelId));
    await expireSecondReceiverOtpsRepo(parcelId, now, tx);
    await tx.insert(auditLogs).values({
      companyId,
      actorUserId: riderUserId,
      entityType: 'parcel',
      entityId: parcelId,
      action: 'PARCEL_SECOND_RECEIVER_SET',
      message: `Second receiver added by rider for ${parcel.bookingCode}`,
      metadata: { secondReceiverId: receiver.id, telephone, source: 'rider-handover' },
    });
    return result;
  });
}
