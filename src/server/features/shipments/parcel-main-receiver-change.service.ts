import { and, eq, inArray, isNull } from 'drizzle-orm';
import { db } from '@/db/config';
import { customers, parcels } from '@/db/schemas';
import { findCustomerNameByExactTelephoneRepo } from '../customers/repository';
import { BadRequest, Conflict } from '../../utils/http-error';
import { recordAuditLog } from '../audit/logger';
import type { CallAttemptInput } from '@/shared/shipments/call-center-attempt';
import { isOfficePickupStatus } from '@/shared/shipments/office-pickup';
import { endPickupQueueForParcelSvc } from '../pickup-queues/service';
import {
  buildCallCenterAttempt,
  callCenterAttemptMatches,
  callCenterAttemptNeedsFollowUp,
  resolveCallDispositionStatus,
} from './call-center-attempt.rules';
import {
  assertMainReceiverChangeCandidate,
  mainReceiverChangeEligibleStatuses,
  normalizeMainReceiverPhone,
} from './parcel-main-receiver-change.rules';

export async function changeMainReceiverWithCallOutcomeSvc(
  input: CallAttemptInput & {
    parcelId: string;
    companyId: string;
    branchId: string;
    locationId?: string | null;
    actorUserId: string;
    telephone: string;
    fullname?: string;
    outcome: 'pickup' | 'delivery' | 'follow_up';
    callResult: 'picked';
  },
) {
  const telephone = normalizeMainReceiverPhone(input.telephone);
  if (!input.companyId || !input.branchId) throw BadRequest('Company and branch are required');

  const result = await db.transaction(async (tx) => {
    const [parcel] = await tx
      .select({
        id: parcels.id,
        bookingCode: parcels.bookingCode,
        receiverId: parcels.receiverId,
        receiverNameSnapshot: parcels.receiverNameSnapshot,
        status: parcels.status,
        companyId: parcels.companyId,
        destinationId: parcels.destinationId,
        pickupLocationId: parcels.pickupLocationId,
        callCenterAssignedToUserId: parcels.callCenterAssignedToUserId,
        isDeleted: parcels.isDeleted,
        callCenterCalledAt: parcels.callCenterCalledAt,
        callCenterAttempt: parcels.callCenterAttempt,
      })
      .from(parcels)
      .where(eq(parcels.id, input.parcelId));
    assertMainReceiverChangeCandidate(parcel, input);
    const now = new Date();
    const attempt = buildCallCenterAttempt(input, parcel.callCenterAttempt, now, true);
    const followUp = callCenterAttemptNeedsFollowUp(attempt);

    const existing = await findCustomerNameByExactTelephoneRepo(
      { companyId: input.companyId, telephone },
      tx,
    );
    const fullname = input.fullname?.trim() ?? '';
    if (!existing && !fullname)
      throw BadRequest('New receiver name is required for an unknown telephone');
    let createdCustomer = false;
    let receiver = existing;
    if (!receiver) {
      const [created] = await tx
        .insert(customers)
        .values({
          companyId: input.companyId,
          fullname,
          telephone,
          createdBy: input.actorUserId,
        })
        .onConflictDoNothing()
        .returning({ id: customers.id });
      createdCustomer = Boolean(created);
      receiver = created
        ? { id: created.id, fullname, telephone, telephone2: null }
        : await findCustomerNameByExactTelephoneRepo({ companyId: input.companyId, telephone }, tx);
      if (!receiver) throw Conflict('Customer telephone is already in use; reload and try again');
    }
    if (receiver.id === parcel.receiverId)
      throw Conflict('This customer is already the main receiver');
    const status = resolveCallDispositionStatus(attempt, parcel.status);
    const [updated] = await tx
      .update(parcels)
      .set({
        receiverId: receiver.id,
        secondReceiverId: null,
        cardId: null,
        cardNumber: null,
        secondCardId: null,
        secondCardNumber: null,
        status,
        callCenterCalledAt: followUp ? null : now,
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
          eq(parcels.isDeleted, false),
          isNull(parcels.callCenterCalledAt),
          isNull(parcels.pendingReceiverHandover),
          callCenterAttemptMatches(input.expectedAttemptId),
          inArray(parcels.status, mainReceiverChangeEligibleStatuses),
          eq(parcels.status, parcel.status),
          eq(parcels.receiverId, parcel.receiverId),
        ),
      )
      .returning({ id: parcels.id });
    if (!updated) throw Conflict('Parcel changed while saving; reload and try again');
    if (isOfficePickupStatus(parcel.status) && !isOfficePickupStatus(status)) {
      await endPickupQueueForParcelSvc({ parcelId: parcel.id, endedBy: input.actorUserId }, tx);
    }
    return { parcel, receiver, status, createdCustomer, attempt };
  });

  await recordAuditLog({
    companyId: input.companyId,
    actorUserId: input.actorUserId,
    entityType: 'parcel',
    entityId: input.parcelId,
    action: 'PARCEL_MAIN_RECEIVER_CHANGED',
    message: `Main receiver changed for ${result.parcel.bookingCode}`,
    metadata: {
      previousReceiverId: result.parcel.receiverId,
      previousReceiverName: result.parcel.receiverNameSnapshot,
      receiverId: result.receiver.id,
      receiverName: result.receiver.fullname,
      telephone,
      outcome: input.outcome,
      attempt: result.attempt,
      status: result.status,
    },
  });
  if (result.createdCustomer) {
    await recordAuditLog({
      companyId: input.companyId,
      actorUserId: input.actorUserId,
      entityType: 'customer',
      entityId: result.receiver.id,
      action: 'CUSTOMER_CREATED',
      message: 'Customer created during main receiver change',
      metadata: { fullname: result.receiver.fullname, telephone },
    });
  }
  return {
    id: result.parcel.id,
    receiverId: result.receiver.id,
    status: result.status,
    receiverName: result.receiver.fullname,
    attempt: result.attempt,
  };
}
