import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db/config';
import { parcels, pickupQueues } from '@/db/schemas';
import { isOfficePickupStatus } from '@/shared/shipments/office-pickup';
import { BadRequest, Conflict, NotFound } from '@/server/utils/http-error';
import { getPickupQueueDate } from './queue-date';

export async function setPickupQueueHold(input: {
  queueId: string;
  companyId: string;
  branchId: string;
  actorId: string;
  comment: string | null;
}) {
  const comment = input.comment?.trim() ?? null;
  if (input.comment !== null && !comment) throw BadRequest('Enter a hold comment');

  return db.transaction(async (tx) => {
    const [ticket] = await tx
      .select({ parcelId: pickupQueues.parcelId, locationId: pickupQueues.locationId })
      .from(pickupQueues)
      .where(
        and(
          eq(pickupQueues.id, input.queueId),
          eq(pickupQueues.companyId, input.companyId),
          eq(pickupQueues.branchId, input.branchId),
        ),
      )
      .limit(1);
    if (!ticket) throw NotFound('Pickup queue ticket not found');

    const [parcel] = await tx
      .select({
        status: parcels.status,
        confirmedAt: parcels.confirmedAt,
        pickupLocationId: parcels.pickupLocationId,
        pending: parcels.pendingReceiverHandover,
      })
      .from(parcels)
      .where(
        and(
          eq(parcels.id, ticket.parcelId),
          eq(parcels.companyId, input.companyId),
          eq(parcels.destinationId, input.branchId),
          eq(parcels.isDeleted, false),
        ),
      )
      .for('update');
    if (
      !parcel ||
      !isOfficePickupStatus(parcel.status) ||
      parcel.confirmedAt ||
      parcel.pending ||
      parcel.pickupLocationId !== ticket.locationId
    )
      throw Conflict('This parcel is no longer eligible for a queue hold');

    const now = new Date();
    const [updated] = await tx
      .update(pickupQueues)
      .set({
        holdComment: comment,
        heldBy: comment ? input.actorId : null,
        updatedAt: now,
      })
      .where(
        and(
          eq(pickupQueues.id, input.queueId),
          eq(pickupQueues.queueDate, getPickupQueueDate(now)),
          isNull(pickupQueues.endedAt),
        ),
      )
      .returning({ id: pickupQueues.id, holdComment: pickupQueues.holdComment });
    if (!updated) throw Conflict('Only an active ticket from today can be put on hold');
    return updated;
  });
}
