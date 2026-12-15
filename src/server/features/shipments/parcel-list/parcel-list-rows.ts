import { parcelBookingPhone } from '@/server/features/shipments/parcel-booking-phone';
import { and, eq, inArray, isNull, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db/config';
import {
  receivingOffices,
  parcels,
  bookings,
  deliveries,
  parcelInternalHolders,
  pickupQueues,
} from '@/db/schemas';
import { handoverNoteProjection } from '../handover-note/projection';
import {
  receivingOfficeJoin,
  receivingOfficeProjection,
} from '../parcel-receiving-office/projection';
import {
  type DbExecutor,
  effectiveParcelReceivedAt,
} from '../parcel-repositories/parcel-repository.types';
import type { createParcelListContext } from './parcel-list-context';
import type { ParcelListPageKey } from './parcel-list-matches';

const textArray = (values: string[]) =>
  sql`array[${sql.join(
    values.map((value) => sql`${value}`),
    sql`, `,
  )}]::text[]`;

/**
 * Restricts the display query to the page keys and keeps their order. A parcel whose page key
 * names a delivery shows only that delivery's row, as it did in the single-query list. A parcel
 * that had no delivery when the page was chosen keeps its row even if one was added meanwhile.
 */
function pageKeyFilter(keys: ParcelListPageKey[]) {
  const rowKey = sql`${parcels.id} || '|' || coalesce(${deliveries.id}, '')`;
  const keyText = textArray(keys.map((key) => `${key.parcelId}|${key.deliveryId ?? ''}`));
  const withoutDelivery = keys.filter((key) => key.deliveryId === null).map((key) => key.parcelId);
  return {
    where: and(
      inArray(parcels.id, [...new Set(keys.map((key) => key.parcelId))]),
      withoutDelivery.length
        ? sql`(${rowKey} = any(${keyText}) or ${parcels.id} = any(${textArray(withoutDelivery)}))`
        : sql`${rowKey} = any(${keyText})`,
    ),
    orderBy: sql`coalesce(array_position(${keyText}, ${rowKey}), array_position(${keyText}, ${parcels.id} || '|'))`,
  };
}

/** Step 2 of the list: display rows for the page keys only, in page order. */
export function selectParcelListRows(
  keys: ParcelListPageKey[],
  context: ReturnType<typeof createParcelListContext>,
  pickupQueueJoin: SQL | undefined,
  executor: DbExecutor = db,
) {
  const {
    s,
    r,
    sr,
    senderName,
    receiverName,
    secondReceiverName,
    rider,
    creator,
    picker,
    callCenterAssignee,
    d,
    sb,
    sl,
    hb,
    ci,
    cg,
    pl,
    hl,
    hw,
    paidPrincipalPsw,
    senderPaidPrincipalPsw,
    receiverPaidPrincipalPsw,
    paidDeliveryFeePsw,
    outstandingPrincipalPsw,
    paidStoragePsw,
    waivedStoragePsw,
  } = context;
  const page = pageKeyFilter(keys);
  return executor
    .select({
      id: parcels.id,
      companyId: parcels.companyId,
      sourceId: parcels.sourceId,
      sourceLocationId: parcels.sourceLocationId,
      destinationId: parcels.destinationId,
      bookingId: parcels.bookingId,
      bookingCode: parcels.bookingCode,
      trackingCode: parcels.trackingCode,
      returnTag: parcels.returnTag,
      returnChargePsw: parcels.returnChargePsw,
      senderId: parcels.senderId,
      senderNameSnapshot: senderName,
      receiverId: parcels.receiverId,
      receiverNameSnapshot: receiverName,
      secondReceiverId: parcels.secondReceiverId,
      secondReceiverNameSnapshot: secondReceiverName,
      status: parcels.status,
      parcelDetails: parcels.parcelDetails,
      parcelContent: parcels.parcelContent,
      ...handoverNoteProjection,
      parcelValuePsw: parcels.parcelValuePsw,
      chargeExemptCustomerType: parcels.chargeExemptCustomerType,
      relatedStaffId: parcels.relatedStaffId,
      relatedStaffNameSnapshot: parcels.relatedStaffNameSnapshot,
      chargePsw: parcels.chargePsw,
      cardId: parcels.cardId,
      cardNumber: parcels.cardNumber,
      secondCardId: parcels.secondCardId,
      secondCardNumber: parcels.secondCardNumber,
      pickupLocationId: parcels.pickupLocationId,
      pickupQueueEnabled: sql<boolean>`coalesce(${pl.usePickupQueue} and ${pl.canReceive}
      and not ${pl.isDeleted} and ${pl.companyId} = ${parcels.companyId}
      and ${pl.branchId} = ${parcels.destinationId}, false)`,
      ...receivingOfficeProjection,
      plannedToBePaidPsw: parcels.plannedToBePaidPsw,
      outstandingPrincipalPsw: outstandingPrincipalPsw.mapWith(Number),
      paidPrincipalPsw: paidPrincipalPsw.mapWith(Number),
      senderPaidPrincipalPsw: senderPaidPrincipalPsw.mapWith(Number),
      receiverPaidPrincipalPsw: receiverPaidPrincipalPsw.mapWith(Number),
      // Storage already paid or cleared (executed waivers); subtracted from the accrual.
      settledStoragePsw: sql<number>`${paidStoragePsw} + ${waivedStoragePsw}`.mapWith(Number),
      outstandingDeliveryFeePsw:
        sql<number>`greatest(coalesce(${deliveries.chargePsw}, 0) - ${paidDeliveryFeePsw}, 0)`.mapWith(
          Number,
        ),
      method: parcels.method,
      taxReportConfirmation: parcels.taxReportConfirmation,
      callSender: parcels.callSender,
      homeDeliveryRequested: parcels.homeDeliveryRequested,
      isDeleted: parcels.isDeleted,
      deletedBy: parcels.deletedBy,
      deletedAt: parcels.deletedAt,
      deleteReason: parcels.deleteReason,
      createdBy: parcels.createdBy,
      processedBy: parcels.processedBy,
      createdAt: parcels.createdAt,
      receivedBy: parcels.receivedBy,
      receivedAt: effectiveParcelReceivedAt(),
      confirmedBy: parcels.confirmedBy,
      confirmedAt: parcels.confirmedAt,
      updatedAt: parcels.updatedAt,
      cashierSessionId: parcels.cashierSessionId,
      bookingCreatedAt: bookings.createdAt,
      sourceName: sb.name,
      sourceLocationName: sl.name,
      destinationName: d.name,
      consignmentId: cg.id,
      consignmentCode: cg.code,
      consignmentSerialForDay: cg.serialForDay,
      consignmentCreatedAt: cg.createdAt,
      senderName,
      senderPhone: parcelBookingPhone('sender', s.telephone),
      senderPhone2: parcelBookingPhone('sender', s.telephone2, 1),
      receiverName,
      receiverPhone: parcelBookingPhone('receiver', r.telephone),
      receiverPhone2: parcelBookingPhone('receiver', r.telephone2, 1),
      secondReceiverName,
      secondReceiverPhone: parcelBookingPhone('secondReceiver', sr.telephone),
      secondReceiverPhone2: parcelBookingPhone('secondReceiver', sr.telephone2, 1),
      dropoffAddress: deliveries.dropoffAddress,
      ...(context.includeAddressCollectedAt
        ? { addressCollectedAt: deliveries.receiverCalledConfirmedAt }
        : {}),
      riderReturnedAt: deliveries.returnedAt,
      deliveryFeePsw: deliveries.chargePsw,
      riderUserId: deliveries.riderUserId,
      riderName: rider.fullname,
      createdByName: creator.fullname,
      pickupLocationName: pl.name,
      pickupQueueId: pickupQueues.id,
      pickupQueueCode: pickupQueues.queueCode,
      pickupQueueNumber: pickupQueues.queueNumber,
      pickupQueueDate: pickupQueues.queueDate,
      shelfPickerStaffId: parcels.shelfPickerStaffId,
      pickerStaffId: sql<
        string | null
      >`coalesce(${parcels.shelfPickerStaffId}, ${pickupQueues.pickerStaffId})`,
      pickerStaffName: picker.fullname,
      callCenterAssignedToUserId: parcels.callCenterAssignedToUserId,
      callCenterAssignedToUserName: callCenterAssignee.fullname,
      callCenterCalledAt: parcels.callCenterCalledAt,
      ...(context.callCenterAttempt ? { callCenterAttempt: context.callCenterAttempt } : {}),
      pickupQueuedAt: pickupQueues.queuedAt,
      pickupQueueEndedAt: pickupQueues.endedAt,
      deliveredAt: deliveries.deliveredAt,
      currentHolderType: parcelInternalHolders.holderType,
      currentHolderBranchId: parcelInternalHolders.branchId,
      currentHolderBranchName: hb.name,
      currentHolderLocationId: parcelInternalHolders.locationId,
      currentHolderLocationName: hl.name,
      currentHolderWarehouseId: parcelInternalHolders.warehouseId,
      currentHolderWarehouseName: hw.name,
    })
    .from(parcels)
    .leftJoin(bookings, eq(parcels.bookingId, bookings.id))
    .leftJoin(s, eq(parcels.senderId, s.id))
    .leftJoin(r, eq(parcels.receiverId, r.id))
    .leftJoin(sr, eq(parcels.secondReceiverId, sr.id))
    .leftJoin(d, eq(parcels.destinationId, d.id))
    .leftJoin(sb, eq(parcels.sourceId, sb.id))
    .leftJoin(sl, eq(sl.id, parcels.sourceLocationId))
    .leftJoin(pl, eq(pl.id, parcels.pickupLocationId))
    .leftJoin(receivingOffices, receivingOfficeJoin)
    .leftJoin(ci, and(eq(ci.parcelId, parcels.id), isNull(ci.removedAt)))
    .leftJoin(cg, eq(cg.id, ci.consignmentId))
    .leftJoin(deliveries, eq(deliveries.parcelId, parcels.id))
    .leftJoin(rider, eq(rider.id, deliveries.riderUserId))
    .leftJoin(creator, eq(creator.id, parcels.createdBy))
    .leftJoin(pickupQueues, pickupQueueJoin)
    .leftJoin(
      picker,
      eq(
        picker.id,
        sql<string>`coalesce(${parcels.shelfPickerStaffId}, ${pickupQueues.pickerStaffId})`,
      ),
    )
    .leftJoin(callCenterAssignee, eq(callCenterAssignee.id, parcels.callCenterAssignedToUserId))
    .leftJoin(parcelInternalHolders, eq(parcelInternalHolders.parcelId, parcels.id))
    .leftJoin(hb, eq(hb.id, parcelInternalHolders.branchId))
    .leftJoin(hl, eq(hl.id, parcelInternalHolders.locationId))
    .leftJoin(hw, eq(hw.id, parcelInternalHolders.warehouseId))
    .where(page.where)
    .orderBy(page.orderBy);
}
