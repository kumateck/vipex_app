import { inArray, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { parcels } from '@/db/schemas';
import { BadRequest, NotFound } from '@/server/utils/http-error';
import {
  canChangeCallDisposition,
  MAX_BULK_CALLS,
  type BulkCallAttemptInput,
} from '@/shared/shipments/call-center-attempt';
import { recordAuditLog } from '../audit/logger';
import { endOpenPickupQueuesRepo } from '../pickup-queues/repository';
import { isOfficePickupStatus } from '@/shared/shipments/office-pickup';
import {
  assertCallCenterContactCandidate,
  callCenterParcelColumns,
} from './parcel-call-center-contact.service';
import {
  buildCallCenterAttempt,
  callCenterAttemptNeedsFollowUp,
  resolveCallDispositionStatus,
} from './call-center-attempt.rules';

export async function saveBulkCallOutcomeSvc(
  input: BulkCallAttemptInput & {
    companyId: string;
    branchId: string;
    locationId?: string | null;
    actorUserId: string;
  },
) {
  const parcelIds = input.parcels.map((parcel) => parcel.parcelId);
  if (
    !input.confirmedSimilar ||
    !parcelIds.length ||
    parcelIds.length > MAX_BULK_CALLS ||
    new Set(parcelIds).size !== parcelIds.length
  ) {
    throw BadRequest(
      'Select unique parcels and confirm they had the same call result and next action',
    );
  }

  const saved = await db.transaction(async (tx) => {
    const candidates = await tx
      .select(callCenterParcelColumns)
      .from(parcels)
      .where(inArray(parcels.id, parcelIds))
      .orderBy(parcels.id)
      .for('update');
    if (candidates.length !== parcelIds.length)
      throw NotFound('One or more assigned parcels were not found');
    const expectedIds = new Map(
      input.parcels.map(({ parcelId, expectedAttemptId }) => [parcelId, expectedAttemptId]),
    );
    const now = new Date();
    const stage = canChangeCallDisposition(candidates[0]!.status);
    const updates = candidates.map((parcel) => {
      assertCallCenterContactCandidate(parcel, input);
      if (canChangeCallDisposition(parcel.status) !== stage) {
        throw BadRequest('Select parcels at the same stage of pickup or delivery');
      }
      const attempt = buildCallCenterAttempt(
        { ...input, expectedAttemptId: expectedIds.get(parcel.id) },
        parcel.callCenterAttempt,
        now,
        stage,
      );
      return {
        id: parcel.id,
        status: resolveCallDispositionStatus(attempt, parcel.status),
        attempt,
      };
    });
    const byId = sql.join(
      updates.map(({ id, status }) => sql`when ${id} then ${status}::smallint`),
      sql` `,
    );
    const attempts = sql.join(
      updates.map(({ id, attempt }) => sql`when ${id} then ${JSON.stringify(attempt)}::jsonb`),
      sql` `,
    );
    await tx
      .update(parcels)
      .set({
        status: sql`case ${parcels.id} ${byId} end`,
        callCenterAttempt: sql`case ${parcels.id} ${attempts} end`,
        callCenterCalledAt: callCenterAttemptNeedsFollowUp(updates[0]!.attempt) ? null : now,
        updatedAt: now,
      })
      .where(inArray(parcels.id, parcelIds));
    if (input.outcome === 'delivery') {
      const leavingPickup = candidates.filter((parcel) => isOfficePickupStatus(parcel.status));
      await endOpenPickupQueuesRepo(
        { parcelIds: leavingPickup.map((parcel) => parcel.id), endedBy: input.actorUserId },
        tx,
      );
    }
    return updates;
  });

  await recordAuditLog({
    companyId: input.companyId,
    actorUserId: input.actorUserId,
    entityType: 'parcel_batch',
    action: 'PARCELS_BULK_CALL_OUTCOME',
    message: `Call center recorded ${saved.length} call attempts`,
    metadata: {
      parcelIds,
      outcome: input.outcome ?? null,
      attempt: saved[0]!.attempt,
      attemptIds: saved.map(({ id, attempt }) => ({ parcelId: id, attemptId: attempt.id })),
    },
  });
  return saved;
}
