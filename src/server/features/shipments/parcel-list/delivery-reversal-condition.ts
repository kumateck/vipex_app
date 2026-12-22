import { and, eq, inArray, isNotNull, or } from 'drizzle-orm';
import { parcels, ParcelStatus } from '@/db/schemas';

/** Receiver deliveries belong to the destination branch, sender returns to the source branch. */
export function deliveryReversalCondition(branchId: string) {
  return or(
    and(
      eq(parcels.destinationId, branchId),
      inArray(parcels.status, [ParcelStatus.DELIVERED_BY_OFFICE, ParcelStatus.DELIVERED_AT_HOME]),
    ),
    and(
      eq(parcels.sourceId, branchId),
      eq(parcels.status, ParcelStatus.RETURNED_TO_SENDER),
      isNotNull(parcels.returnTag),
    ),
  );
}
