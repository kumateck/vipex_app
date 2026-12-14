import { parcelBookingPhone } from '@/server/features/shipments/parcel-booking-phone';
import { and, asc, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/db/config';
import { branches, customers, deliveries, parcels, payments } from '@/db/schemas';
import { PaymentComponent, PaymentMethod } from '@/db/schemas/enums';

export type RiderDeliveryRow = {
  deliveryId: string;
  parcelId: string;
  riderUserId: string | null;
  riderAssignedAt: Date | null;
  riderCompletedAt: Date | null;
  returnedAt: Date | null;
  deliveryStatus: string;
  hasPendingDeliveryChange: boolean;
  signatureImage: string | null;
  dropoffAddress: string | null;
  deliveryFeePsw: number;
  amountPaidPsw: number;
  riderCollectedPrincipalPsw: number;
  riderCollectedDeliveryFeePsw: number;
  riderCollectionRecordedAt: Date | null;
  principalCollectableAtCompletionPsw: number;
  deliveryFeeCollectableAtCompletionPsw: number;
  trackingCode: string;
  bookingCode: string;
  parcelStatus: number;
  parcelDetails: string;
  parcelContent: string;
  plannedToBePaidPsw: number;
  outstandingPrincipalPsw: number;
  outstandingDeliveryFeePsw: number;
  chargePsw: number;
  destinationId: string;
  destinationName: string | null;
  /** Destination branch `requirePickupOtp`; doorstep handover follows office pickup. */
  requirePickupOtp: boolean;
  receiverId: string;
  receiverName: string | null;
  receiverPhone: string | null;
  secondReceiverId: string | null;
  secondReceiverName: string | null;
  secondReceiverPhone: string | null;
  callSender: boolean;
  homeDeliveryRequested: boolean;
  createdAt: Date;
  updatedAt: Date;
};

const paidPrincipalPsw = sql<number>`coalesce((select sum(${payments.grossAmountPsw})
  from ${payments} where ${payments.parcelId} = ${parcels.id}
  and ${payments.component} = ${PaymentComponent.PRINCIPAL}
  and ${payments.voidedAt} is null), 0)`;
const paidDeliveryFeePsw = sql<number>`coalesce((select sum(${payments.grossAmountPsw})
  from ${payments} where ${payments.parcelId} = ${parcels.id}
  and ${payments.component} = ${PaymentComponent.DELIVERY_FEE}
  and ${payments.voidedAt} is null), 0)`;
const principalPaidBeforeCompletionPsw = sql<number>`coalesce((select sum(${payments.grossAmountPsw})
  from ${payments} where ${payments.parcelId} = ${parcels.id}
  and ${payments.component} = ${PaymentComponent.PRINCIPAL}
  and ${payments.voidedAt} is null
  and ${payments.receivedAt} <= ${deliveries.riderCompletedAt}), 0)`;
const principalPaidAfterCompletionPsw = sql<number>`coalesce((select sum(${payments.grossAmountPsw})
  from ${payments} where ${payments.parcelId} = ${parcels.id}
  and ${payments.component} = ${PaymentComponent.PRINCIPAL}
  and ${payments.voidedAt} is null
  and ${payments.receivedAt} > ${deliveries.riderCompletedAt}), 0)`;
const deliveryFeePaidBeforeCompletionPsw = sql<number>`coalesce((select sum(${payments.grossAmountPsw})
  from ${payments} where ${payments.parcelId} = ${parcels.id}
  and ${payments.component} = ${PaymentComponent.DELIVERY_FEE}
  and ${payments.voidedAt} is null
  and ${payments.receivedAt} <= ${deliveries.riderCompletedAt}), 0)`;

const outstandingPrincipalPsw = sql<number>`case when ${parcels.method} = ${PaymentMethod.CREDIT}
  then 0 else greatest(${parcels.plannedToBePaidPsw} - ${paidPrincipalPsw}, 0) end`.mapWith(Number);
const outstandingDeliveryFeePsw = sql<number>`greatest(
  ${deliveries.chargePsw} - ${paidDeliveryFeePsw}, 0)`.mapWith(Number);
const principalCollectableAtCompletionPsw = sql<number>`greatest(
  ${parcels.plannedToBePaidPsw} + ${principalPaidAfterCompletionPsw}
    - ${principalPaidBeforeCompletionPsw}, 0)`.mapWith(Number);
const deliveryFeeCollectableAtCompletionPsw = sql<number>`greatest(
  ${deliveries.chargePsw} - ${deliveryFeePaidBeforeCompletionPsw}, 0)`.mapWith(Number);

const riderDeliverySelection = {
  deliveryId: deliveries.id,
  parcelId: deliveries.parcelId,
  riderUserId: deliveries.riderUserId,
  riderAssignedAt: deliveries.riderAssignedAt,
  riderCompletedAt: deliveries.riderCompletedAt,
  returnedAt: deliveries.returnedAt,
  deliveryStatus: deliveries.status,
  hasPendingDeliveryChange: sql<boolean>`coalesce(${deliveries.changeRequestStatus} = 'PENDING', false)`,
  signatureImage: deliveries.signatureImage,
  dropoffAddress: deliveries.dropoffAddress,
  deliveryFeePsw: deliveries.chargePsw,
  amountPaidPsw: deliveries.amountPaidPsw,
  riderCollectedPrincipalPsw: deliveries.riderCollectedPrincipalPsw,
  riderCollectedDeliveryFeePsw: deliveries.riderCollectedDeliveryFeePsw,
  riderCollectionRecordedAt: deliveries.riderCollectionRecordedAt,
  principalCollectableAtCompletionPsw,
  deliveryFeeCollectableAtCompletionPsw,
  trackingCode: parcels.trackingCode,
  bookingCode: parcels.bookingCode,
  parcelStatus: parcels.status,
  parcelDetails: parcels.parcelDetails,
  parcelContent: parcels.parcelContent,
  plannedToBePaidPsw: parcels.plannedToBePaidPsw,
  outstandingPrincipalPsw,
  outstandingDeliveryFeePsw,
  chargePsw: parcels.chargePsw,
  destinationId: parcels.destinationId,
  secondReceiverId: parcels.secondReceiverId,
  callSender: parcels.callSender,
  homeDeliveryRequested: parcels.homeDeliveryRequested,
  createdAt: deliveries.createdAt,
  updatedAt: deliveries.updatedAt,
};

export async function listDoorstepByRiderRepo(input: {
  riderUserId: string;
  parcelStatuses?: number[] | null;
}): Promise<RiderDeliveryRow[]> {
  const receiver = alias(customers, 'r');
  const secondReceiver = alias(customers, 'sr');
  const destination = alias(branches, 'd');
  const conditions = [
    eq(deliveries.riderUserId, input.riderUserId),
    eq(deliveries.isDeleted, false),
  ];
  if (input.parcelStatuses?.length) conditions.push(inArray(parcels.status, input.parcelStatuses));

  return db
    .select({
      ...riderDeliverySelection,
      destinationName: destination.name,
      requirePickupOtp: sql<boolean>`coalesce(${destination.requirePickupOtp}, true)`,
      receiverId: parcels.receiverId,
      receiverName: sql<string>`coalesce(nullif(btrim(${parcels.receiverNameSnapshot}), ''), ${receiver.fullname}, '')`,
      receiverPhone: parcelBookingPhone('receiver', receiver.telephone),
      secondReceiverName: sql<
        string | null
      >`coalesce(nullif(btrim(${parcels.secondReceiverNameSnapshot}), ''), ${secondReceiver.fullname})`,
      secondReceiverPhone: parcelBookingPhone('secondReceiver', secondReceiver.telephone),
    })
    .from(deliveries)
    .innerJoin(parcels, eq(parcels.id, deliveries.parcelId))
    .leftJoin(receiver, eq(receiver.id, parcels.receiverId))
    .leftJoin(secondReceiver, eq(secondReceiver.id, parcels.secondReceiverId))
    .leftJoin(destination, eq(destination.id, parcels.destinationId))
    .where(and(...conditions))
    .orderBy(desc(deliveries.updatedAt), asc(deliveries.id));
}

export async function listDoorstepByBranchRepo(input: {
  branchId: string;
  parcelStatuses?: number[] | null;
}): Promise<RiderDeliveryRow[]> {
  const receiver = alias(customers, 'r');
  const secondReceiver = alias(customers, 'sr');
  const destination = alias(branches, 'd');
  const conditions = [
    eq(parcels.destinationId, input.branchId),
    eq(deliveries.isDeleted, false),
    isNotNull(deliveries.riderUserId),
  ];
  if (input.parcelStatuses?.length) conditions.push(inArray(parcels.status, input.parcelStatuses));

  return db
    .select({
      ...riderDeliverySelection,
      destinationName: destination.name,
      requirePickupOtp: sql<boolean>`coalesce(${destination.requirePickupOtp}, true)`,
      receiverId: parcels.receiverId,
      receiverName: sql<string>`coalesce(nullif(btrim(${parcels.receiverNameSnapshot}), ''), ${receiver.fullname}, '')`,
      receiverPhone: parcelBookingPhone('receiver', receiver.telephone),
      secondReceiverName: sql<
        string | null
      >`coalesce(nullif(btrim(${parcels.secondReceiverNameSnapshot}), ''), ${secondReceiver.fullname})`,
      secondReceiverPhone: parcelBookingPhone('secondReceiver', secondReceiver.telephone),
    })
    .from(deliveries)
    .innerJoin(parcels, eq(parcels.id, deliveries.parcelId))
    .leftJoin(receiver, eq(receiver.id, parcels.receiverId))
    .leftJoin(secondReceiver, eq(secondReceiver.id, parcels.secondReceiverId))
    .leftJoin(destination, eq(destination.id, parcels.destinationId))
    .where(and(...conditions))
    .orderBy(desc(deliveries.updatedAt), asc(deliveries.id));
}
