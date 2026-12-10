import type { CallCenterAttempt } from '@/shared/shipments/call-center-attempt';
import { createParcelListContext } from '../parcel-list/parcel-list-context';
import {
  countParcelListMatches,
  selectParcelListPageKeys,
} from '../parcel-list/parcel-list-matches';
import { createParcelListOrder } from '../parcel-list/parcel-list-order';
import { selectParcelListRows } from '../parcel-list/parcel-list-rows';
import { parcelSearchMode } from '../parcel-list/parcel-search-index-readiness';
import { withParcelSearchTimeout } from '../parcel-list/parcel-list-search-timeout';
import { db } from '@/db/config';
import { type DbExecutor, type ParcelRow, type ListParcelsParams } from './parcel-repository.types';

/**
 * Parcel list in two steps: pick the page as (parcel, delivery) keys using only the joins the
 * filters and sort read, then build display rows for those keys alone. Rows, order and totals
 * match the former single query, which joined every display table for every match before sorting.
 */
export async function listParcelsRepo(
  p: ListParcelsParams,
  executor: DbExecutor = db,
): Promise<{
  data: (ParcelRow & {
    bookingCreatedAt: Date | null;
    sourceName: string | null;
    destinationName: string | null;
    consignmentId: string | null;
    consignmentCode: string | null;
    consignmentSerialForDay: number | null;
    consignmentCreatedAt: Date | null;
    senderName: string | null;
    senderPhone: string | null;
    senderPhone2: string | null;
    receiverName: string | null;
    receiverPhone: string | null;
    receiverPhone2: string | null;
    secondReceiverName: string | null;
    secondReceiverPhone: string | null;
    secondReceiverPhone2: string | null;
    dropoffAddress: string | null;
    addressCollectedAt?: Date | null;
    riderReturnedAt: Date | null;
    deliveryFeePsw: number | null;
    riderUserId: string | null;
    riderName: string | null;
    createdByName: string | null;
    pickupLocationName: string | null;
    pickupQueueId: string | null;
    pickupQueueCode: string | null;
    pickupQueueNumber: number | null;
    pickupQueueDate: Date | null;
    pickerStaffId: string | null;
    pickerStaffName: string | null;
    callCenterAssignedToUserId: string | null;
    callCenterAssignedToUserName: string | null;
    callCenterCalledAt: Date | null;
    callCenterAttempt?: CallCenterAttempt | null;
    pickupQueuedAt: Date | null;
    pickupQueueEndedAt: Date | null;
    deliveredAt: Date | null;
    currentHolderType: number | null;
    currentHolderBranchId: string | null;
    currentHolderBranchName: string | null;
    currentHolderLocationId: string | null;
    currentHolderLocationName: string | null;
    currentHolderWarehouseId: string | null;
    currentHolderWarehouseName: string | null;
    outstandingPrincipalPsw: number;
    paidPrincipalPsw: number;
    senderPaidPrincipalPsw: number;
    receiverPaidPrincipalPsw: number;
    outstandingDeliveryFeePsw: number;
    settledStoragePsw: number;
  })[];
  totalRecords: number;
  totalRecordsIsLowerBound: boolean;
}> {
  const context = createParcelListContext(p);
  const searchMode = p.search ? await parcelSearchMode.resolve() : 'scan';
  const order = createParcelListOrder(p, context, new Date(), searchMode);
  if (p.search) {
    // Searches run one after another on a single connection with a statement timeout.
    return withParcelSearchTimeout(executor, async (tx) => {
      const total = await countParcelListMatches(p, context, order, tx);
      const keys = await selectParcelListPageKeys(p, context, order, tx);
      const data = keys.length
        ? await selectParcelListRows(keys, context, order.pickupQueueJoin, tx)
        : [];
      return { data, ...total };
    });
  }
  const [total, keys] = await Promise.all([
    countParcelListMatches(p, context, order, executor),
    selectParcelListPageKeys(p, context, order, executor),
  ]);
  const data = keys.length
    ? await selectParcelListRows(keys, context, order.pickupQueueJoin, executor)
    : [];
  return { data, ...total };
}
