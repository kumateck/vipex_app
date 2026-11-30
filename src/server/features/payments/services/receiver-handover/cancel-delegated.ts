import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { parcels } from '@/db/schemas';
import { Forbidden } from '@/server/utils/http-error';
import { recordReceiverDelegationWork } from '../../../cashiers/receiver-delegation/handover';
import { signalReceiverHandoverChange } from '../receiver-handover-changes';
import { getPending, lockParcel, type Action } from './scope';

export async function cancelDelegatedReceiverHandover(input: Action) {
  const result = await db.transaction(async (tx) => {
    const parcel = await lockParcel(input, tx);
    const pending = getPending(parcel, input.handoverId);
    if (!pending.paymentPlan || pending.delegation?.ownerId !== input.actorId)
      throw Forbidden('Only the original receiver cashier can cancel this delegated handover');
    const previous = pending.snapshot.handover;
    await tx
      .update(parcels)
      .set({
        pendingReceiverHandover: null,
        ...(previous ?? {}),
        updatedAt: new Date(),
      })
      .where(eq(parcels.id, parcel.id));
    await recordReceiverDelegationWork(pending, parcel.id, input.actorId, 'cancelled', tx);
    return { id: parcel.id };
  });
  signalReceiverHandoverChange(input);
  return result;
}
