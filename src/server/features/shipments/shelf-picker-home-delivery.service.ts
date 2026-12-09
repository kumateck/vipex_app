import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db/config';
import { parcels, ParcelStatus } from '@/db/schemas';
import { isOfficePickupStatus } from '@/shared/shipments/office-pickup';
import { Conflict, NotFound } from '../../utils/http-error';
import { recordAuditLog } from '../audit/logger';
import { endPickupQueueForParcelSvc } from '../pickup-queues/service';

export function assertShelfPickerHomeDeliveryCandidate(
  parcel: { status: number } | null | undefined,
): asserts parcel is { status: number } {
  if (!parcel) throw NotFound('Parcel not found at your branch');
  if (!isOfficePickupStatus(parcel.status)) {
    throw Conflict('Only parcels eligible for office pickup can be moved to home delivery');
  }
}

export async function requestShelfPickerHomeDeliverySvc(input: {
  parcelId: string;
  companyId: string;
  branchId: string;
  actorUserId: string;
}) {
  const { bookingCode, status: previousStatus } = await db.transaction(async (tx) => {
    const [parcel] = await tx
      .select({ status: parcels.status, bookingCode: parcels.bookingCode })
      .from(parcels)
      .where(
        and(
          eq(parcels.id, input.parcelId),
          eq(parcels.companyId, input.companyId),
          eq(parcels.destinationId, input.branchId),
          eq(parcels.isDeleted, false),
        ),
      );
    assertShelfPickerHomeDeliveryCandidate(parcel);

    const [updated] = await tx
      .update(parcels)
      .set({ status: ParcelStatus.HOME_DELIVERY_REQUESTED, updatedAt: new Date() })
      .where(
        and(
          eq(parcels.id, input.parcelId),
          eq(parcels.companyId, input.companyId),
          eq(parcels.destinationId, input.branchId),
          eq(parcels.status, parcel.status),
          eq(parcels.isDeleted, false),
          isNull(parcels.confirmedAt),
          isNull(parcels.pendingReceiverHandover),
        ),
      )
      .returning({ id: parcels.id });
    if (!updated) throw Conflict('Parcel changed while requesting delivery; reload and try again');
    await endPickupQueueForParcelSvc({ parcelId: input.parcelId, endedBy: input.actorUserId }, tx);
    return parcel;
  });

  await recordAuditLog({
    companyId: input.companyId,
    actorUserId: input.actorUserId,
    entityType: 'parcel',
    entityId: input.parcelId,
    action: 'PARCEL_HOME_DELIVERY_REQUESTED',
    message: `Home delivery requested for ${bookingCode} from Shelf Picker Update`,
    metadata: { previousStatus },
  });
  return { id: input.parcelId, status: ParcelStatus.HOME_DELIVERY_REQUESTED };
}
