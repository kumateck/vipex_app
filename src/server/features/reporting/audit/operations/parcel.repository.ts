import { and, asc, count, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { deliveries, parcelInternalHolders, parcels } from '@/db/schemas';
import { ParcelStatus } from '@/db/schemas/enums';
import type { EvidenceTransaction } from '../evidence/register';
import type { EvidenceScope } from '../evidence/scope';
import { atEitherBranch, countMatching, withinEvidencePeriod } from './conditions';

const delivered = inArray(parcels.status, [
  ParcelStatus.DELIVERED_BY_OFFICE,
  ParcelStatus.DELIVERED_AT_HOME,
]);
const returned = inArray(parcels.status, [
  ParcelStatus.RETURNED_TO_OFFICE,
  ParcelStatus.RETURNED_TO_SENDER,
  ParcelStatus.RETURN_TO_SOURCE,
]);
const deleted = eq(parcels.isDeleted, true);
const active = eq(parcels.isDeleted, false);
const cancelled = eq(parcels.status, ParcelStatus.CANCELLED);
const heldOrFlagged = inArray(parcels.status, [
  ParcelStatus.DISCREPANCY,
  ParcelStatus.AGED_IN_WAREHOUSE,
]);
const hasException = sql<boolean>`(${deleted} or ${returned} or ${cancelled} or ${heldOrFlagged})`;

export async function listParcelLifecycle(
  tx: EvidenceTransaction,
  scope: EvidenceScope,
  filters: { exceptionsOnly?: boolean; parcelId?: string },
  limit: number,
  offset: number,
) {
  const where = and(
    eq(parcels.companyId, scope.companyId),
    atEitherBranch(scope, parcels.sourceId, parcels.destinationId),
    withinEvidencePeriod(parcels.createdAt, scope),
    filters.parcelId ? eq(parcels.id, filters.parcelId) : undefined,
    filters.exceptionsOnly ? hasException : undefined,
  );
  const [totals] = await tx
    .select({
      totalRecords: count(),
      received: countMatching(and(active, isNotNull(parcels.receivedAt))!),
      delivered: countMatching(and(active, delivered)!),
      returned: countMatching(and(active, returned)!),
      cancelled: countMatching(and(active, cancelled)!),
      inTransit: countMatching(and(active, eq(parcels.status, ParcelStatus.IN_TRANSIT))!),
      deleted: countMatching(deleted),
      exceptions: countMatching(hasException),
    })
    .from(parcels)
    .where(where);

  const delivery = tx
    .select({
      id: deliveries.id,
      deliveredAt: deliveries.deliveredAt,
      mode: deliveries.mode,
      riderUserId: deliveries.riderUserId,
    })
    .from(deliveries)
    .where(
      and(
        eq(deliveries.parcelId, parcels.id),
        eq(deliveries.isDeleted, false),
        isNotNull(deliveries.deliveredAt),
        delivered,
        active,
      ),
    )
    .orderBy(desc(deliveries.deliveredAt), desc(deliveries.id))
    .limit(1)
    .as('latest_delivery');
  const row = {
    parcelId: parcels.id,
    bookingCode: parcels.bookingCode,
    trackingCode: parcels.trackingCode,
    sourceBranchId: parcels.sourceId,
    destinationBranchId: parcels.destinationId,
    status: parcels.status,
    deleted: parcels.isDeleted,
    hasException,
    bookedAt: parcels.createdAt,
    bookedByUserId: parcels.createdBy,
    receivedAt: parcels.receivedAt,
    receivedByUserId: parcels.receivedBy,
    confirmedAt: parcels.confirmedAt,
    confirmedByUserId: parcels.confirmedBy,
    deliveryId: delivery.id,
    deliveredAt: delivery.deliveredAt,
    deliveryMode: delivery.mode,
    riderUserId: delivery.riderUserId,
    holderBranchId: parcelInternalHolders.branchId,
    holderType: parcelInternalHolders.holderType,
    holderLocationId: parcelInternalHolders.locationId,
    holderWarehouseId: parcelInternalHolders.warehouseId,
    deletedAt: parcels.deletedAt,
    deletedByUserId: parcels.deletedBy,
  };
  const rows = await tx
    .select(row)
    .from(parcels)
    .leftJoinLateral(delivery, sql`true`)
    .leftJoin(
      parcelInternalHolders,
      and(
        eq(parcelInternalHolders.parcelId, parcels.id),
        eq(parcelInternalHolders.companyId, parcels.companyId),
      ),
    )
    .where(where)
    .orderBy(asc(parcels.createdAt), asc(parcels.id))
    .limit(limit)
    .offset(offset);

  return { totals: totals!, rows, columns: Object.keys(row) as (keyof typeof row)[] };
}
