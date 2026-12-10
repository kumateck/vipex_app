import { isParcelInCallCenterScope } from './call-center-scope';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import { db } from '@/db/config';
import { customers, parcels } from '@/db/schemas';
import { BadRequest, Conflict, NotFound } from '@/server/utils/http-error';
import { recordAuditLog } from '../audit/logger';
import { endPickupQueueForParcelSvc } from '../pickup-queues/service';
import { isOfficePickupStatus } from '@/shared/shipments/office-pickup';
import {
  CALL_DISPOSITION_STATUSES,
  CALLABLE_PARCEL_STATUSES,
  type CallAttemptInput,
  type CallDisposition,
} from '@/shared/shipments/call-center-attempt';
import {
  buildCallCenterAttempt,
  callCenterAttemptMatches,
  callCenterAttemptNeedsFollowUp,
  resolveCallDispositionStatus,
} from './call-center-attempt.rules';

export const callCenterParcelColumns = {
  id: parcels.id,
  companyId: parcels.companyId,
  destinationId: parcels.destinationId,
  pickupLocationId: parcels.pickupLocationId,
  callCenterAssignedToUserId: parcels.callCenterAssignedToUserId,
  callCenterCalledAt: parcels.callCenterCalledAt,
  callCenterAttempt: parcels.callCenterAttempt,
  pendingReceiverHandover: parcels.pendingReceiverHandover,
  status: parcels.status,
  isDeleted: parcels.isDeleted,
};

export function assertCallCenterContactCandidate<
  T extends {
    companyId: string;
    destinationId: string;
    pickupLocationId?: string | null;
    callCenterAssignedToUserId: string | null;
    callCenterCalledAt: Date | null;
    pendingReceiverHandover?: unknown;
    status: number;
    isDeleted: boolean;
  },
>(
  parcel: T | null | undefined,
  input: {
    companyId: string;
    branchId: string;
    locationId?: string | null;
    actorUserId: string;
    outcome?: CallDisposition;
  },
): asserts parcel is T {
  if (
    !parcel ||
    parcel.isDeleted ||
    !isParcelInCallCenterScope(parcel, input) ||
    parcel.callCenterAssignedToUserId !== input.actorUserId
  )
    throw NotFound('Assigned parcel not found at your branch');
  if (parcel.callCenterCalledAt || !CALLABLE_PARCEL_STATUSES.includes(parcel.status)) {
    throw Conflict('This parcel no longer needs a call');
  }
  if (parcel.pendingReceiverHandover) {
    throw Conflict('This parcel has a receiver handover in progress');
  }
  if (
    (input.outcome === 'pickup' || input.outcome === 'delivery') &&
    !CALL_DISPOSITION_STATUSES.includes(parcel.status)
  ) {
    throw Conflict('This parcel can no longer change its call outcome');
  }
}

export async function recordCallCenterContactSvc(
  input: CallAttemptInput & {
    parcelId: string;
    companyId: string;
    branchId: string;
    locationId?: string | null;
    actorUserId: string;
    outcome?: CallDisposition;
    secondReceiverId?: string | null;
  },
) {
  if (!input.companyId || !input.branchId) throw BadRequest('Company and branch are required');
  if (input.secondReceiverId !== undefined && input.outcome !== 'pickup') {
    throw BadRequest('Second receiver can change only with a pickup preference');
  }
  const result = await db.transaction(async (tx) => {
    const [parcel] = await tx
      .select(callCenterParcelColumns)
      .from(parcels)
      .where(eq(parcels.id, input.parcelId));
    assertCallCenterContactCandidate(parcel, input);
    const now = new Date();
    const attempt = buildCallCenterAttempt(
      input,
      parcel.callCenterAttempt,
      now,
      CALL_DISPOSITION_STATUSES.includes(parcel.status),
    );
    const followUp = callCenterAttemptNeedsFollowUp(attempt);
    if (input.secondReceiverId) {
      const [receiver] = await tx
        .select({ id: customers.id })
        .from(customers)
        .where(
          and(
            eq(customers.id, input.secondReceiverId),
            eq(customers.companyId, input.companyId),
            eq(customers.isDeleted, false),
          ),
        )
        .limit(1);
      if (!receiver) throw NotFound('Second receiver not found in your company');
    }
    const status = resolveCallDispositionStatus(attempt, parcel.status);
    const calledAt = followUp ? null : now;
    const [updated] = await tx
      .update(parcels)
      .set({
        status,
        ...(input.secondReceiverId !== undefined
          ? { secondReceiverId: input.secondReceiverId }
          : {}),
        callCenterCalledAt: calledAt,
        callCenterAttempt: attempt,
        updatedAt: now,
      })
      .where(
        and(
          eq(parcels.id, input.parcelId),
          eq(parcels.companyId, input.companyId),
          eq(parcels.destinationId, input.branchId),
          input.locationId ? eq(parcels.pickupLocationId, input.locationId) : undefined,
          eq(parcels.callCenterAssignedToUserId, input.actorUserId),
          eq(parcels.status, parcel.status),
          eq(parcels.isDeleted, false),
          isNull(parcels.callCenterCalledAt),
          isNull(parcels.pendingReceiverHandover),
          callCenterAttemptMatches(input.expectedAttemptId),
          inArray(parcels.status, CALLABLE_PARCEL_STATUSES),
        ),
      )
      .returning({ id: parcels.id });
    if (!updated) throw Conflict('Parcel changed while recording the call');
    if (isOfficePickupStatus(parcel.status) && !isOfficePickupStatus(status)) {
      await endPickupQueueForParcelSvc({ parcelId: parcel.id, endedBy: input.actorUserId }, tx);
    }
    return {
      id: updated.id,
      status,
      calledAt: calledAt?.toISOString() ?? null,
      attempt,
    };
  });
  await recordAuditLog({
    companyId: input.companyId,
    actorUserId: input.actorUserId,
    entityType: 'parcel',
    entityId: input.parcelId,
    action: 'PARCEL_CALL_CENTER_CALLED',
    message: 'Call center recorded a call attempt',
    metadata: { outcome: input.outcome ?? null, status: result.status, attempt: result.attempt },
  });
  return result;
}
