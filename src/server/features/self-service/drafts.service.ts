import { fingerprintBookingRequest, readBookingRequest } from '../booking-references';
import {
  resolveBookingExemptions,
  withDraftCustomerTypes,
  withDraftCustomerTypesList,
} from '../shipments/charge-exemption';
import { BadRequest, Conflict, Forbidden, NotFound } from '@/server/utils/http-error';
import { fromPesewas } from '@/server/utils/gh-money';
import { resolveBookingCustomerId } from '@/server/features/customers/booking-merge';
import { findOrCreateCustomerSvc } from '@/server/features/customers/service';
import {
  createBookingWithParcelsSvc,
  type CreateBookingWithParcelsBody,
} from '@/server/features/shipments/booking-with-parcels.service';
import { getParcelChargeValidationError } from '@/shared/shipments/parcel-charge-policy';
import {
  ParcelStatus,
  PaymentMethod,
  PaymentResponsibility,
  SelfServiceDraftStatus,
} from '@/db/schemas/enums';
import type { AuthUser } from '@/server/plugins/auth';
import {
  cancelSelfServiceDraftRepo,
  claimSelfServiceDraftRepo,
  getSelfServiceDraftRepo,
  listSelfServiceDraftsForBranchRepo,
  markSelfServiceDraftCompletedRepo,
  releaseSelfServiceDraftRepo,
} from './drafts.repository';
import { validateSelfServiceDestinationSvc } from './destination.service';
import { resolveCompletedCallSender } from './draft-completion-call-sender';
import { claimedDraftExpiry } from './draft-expiry';

export async function listSelfServiceDraftsSvc(agentUser: AuthUser) {
  if (!agentUser.companyId || !agentUser.branchId) throw Forbidden('Branch context is required');
  const drafts = await listSelfServiceDraftsForBranchRepo({
    companyId: agentUser.companyId,
    branchId: agentUser.branchId,
    statuses: [SelfServiceDraftStatus.PENDING, SelfServiceDraftStatus.CLAIMED],
  });
  return withDraftCustomerTypesList(drafts);
}

async function getOwnedDraft(id: string, agentUser: AuthUser) {
  if (!agentUser.companyId || !agentUser.branchId) throw Forbidden('Branch context is required');
  const draft = await getSelfServiceDraftRepo(id, agentUser.companyId);
  if (!draft) throw NotFound('Draft not found');
  if (draft.branchId !== agentUser.branchId) throw Forbidden('Draft belongs to a different branch');
  if (
    draft.expiresAt.getTime() <= Date.now() &&
    draft.status !== SelfServiceDraftStatus.COMPLETED
  ) {
    throw NotFound('This draft has expired');
  }
  return draft;
}

export async function getSelfServiceDraftSvc(id: string, agentUser: AuthUser) {
  return withDraftCustomerTypes(await getOwnedDraft(id, agentUser));
}

export async function claimSelfServiceDraftSvc(id: string, agentUser: AuthUser) {
  const draft = await getOwnedDraft(id, agentUser);
  const claimed = await claimSelfServiceDraftRepo({
    id,
    companyId: agentUser.companyId!,
    claimedBy: agentUser.sub,
    expiresAt: claimedDraftExpiry(draft.expiresAt),
  });
  if (!claimed) throw Conflict('This draft was already claimed or completed by someone else');
  return withDraftCustomerTypes(claimed);
}

export async function releaseSelfServiceDraftSvc(id: string, agentUser: AuthUser) {
  const draft = await getOwnedDraft(id, agentUser);
  const released = await releaseSelfServiceDraftRepo({
    id,
    companyId: draft.companyId,
    claimedBy: agentUser.sub,
    expectedUpdatedAt: draft.updatedAt,
  });
  if (!released) throw Conflict('Only the current claim holder can unclaim this draft');
  return withDraftCustomerTypes(released);
}

export type CompleteSelfServiceDraftInput = {
  destinationId: string;
  pickupLocationId?: string | null;
  parcelDetails: string;
  chargeCedis: number | string;
  paymentResponsibility: 'SENDER' | 'RECEIVER' | 'SPLIT';
  senderSettlementMode: 'PAY_NOW' | 'CREDIT';
  senderPartialPaymentCedis?: number | string | null;
  callSender?: boolean;
  homeDeliveryRequested?: boolean;
  chargeAgentUserId?: string | null;
  relatedStaffId?: string | null;
};

export async function completeSelfServiceDraftSvc(
  id: string,
  agentInput: CompleteSelfServiceDraftInput,
  agentUser: AuthUser,
) {
  const draft = await getOwnedDraft(id, agentUser);
  const request = {
    companyId: draft.companyId,
    actorId: agentUser.sub,
    requestId: `self-service:${draft.id}`,
    fingerprint: fingerprintBookingRequest(agentInput),
  };
  const replay = await readBookingRequest(request);
  if (replay) return replay;
  if (draft.status !== SelfServiceDraftStatus.CLAIMED || draft.claimedBy !== agentUser.sub) {
    throw Conflict('Claim this draft before completing it');
  }
  if (!agentInput.pickupLocationId) throw BadRequest('Select a receiving location');
  const destination = await validateSelfServiceDestinationSvc({
    sourceBranchId: draft.branchId,
    companyId: draft.companyId,
    destinationBranchId: agentInput.destinationId,
    destinationLocationId: agentInput.pickupLocationId,
  });

  // A customerId already on the draft means the customer-facing phone lookup
  // found an exact match at submission time - attach that record directly
  // rather than re-resolving by phone (avoids a second lookup and any drift
  // between submission and completion).
  const [senderId, receiverId] = await Promise.all([
    draft.senderCustomerId
      ? resolveBookingCustomerId(agentUser.companyId!, draft.senderCustomerId)
      : findOrCreateCustomerSvc({
          companyId: agentUser.companyId!,
          fullname: draft.senderFullname,
          telephone: draft.senderPhone,
          telephone2: draft.senderPhone2,
          createdBy: agentUser.sub,
          forBooking: true,
        }).then((c) => c.id),
    draft.receiverCustomerId
      ? resolveBookingCustomerId(agentUser.companyId!, draft.receiverCustomerId)
      : findOrCreateCustomerSvc({
          companyId: agentUser.companyId!,
          fullname: draft.receiverFullname,
          telephone: draft.receiverPhone,
          telephone2: draft.receiverPhone2,
          createdBy: agentUser.sub,
          forBooking: true,
        }).then((c) => c.id),
  ]);

  const chargeCedis = Number(agentInput.chargeCedis);
  const partialCedis = Number(agentInput.senderPartialPaymentCedis ?? 0);
  const plannedToBePaidCedis =
    agentInput.paymentResponsibility === 'RECEIVER'
      ? chargeCedis
      : agentInput.paymentResponsibility === 'SPLIT'
        ? Math.max(chargeCedis - partialCedis, 0)
        : 0;

  const [exemptionType] = await resolveBookingExemptions({
    companyId: agentUser.companyId!,
    senderId,
    parcels: [{ receiverId }],
  });
  const chargeValidationError = getParcelChargeValidationError({
    chargeExemptCustomerType: exemptionType,
    chargeCedis,
    plannedToBePaidCedis,
  });
  if (chargeValidationError) throw BadRequest(chargeValidationError);

  const paymentResponsibility =
    agentInput.paymentResponsibility === 'SENDER'
      ? PaymentResponsibility.SENDER
      : agentInput.paymentResponsibility === 'RECEIVER'
        ? PaymentResponsibility.RECIPIENT
        : PaymentResponsibility.SPLIT;

  const method =
    agentInput.paymentResponsibility === 'SENDER' && agentInput.senderSettlementMode === 'CREDIT'
      ? PaymentMethod.CREDIT
      : PaymentMethod.CASH;

  const body: CreateBookingWithParcelsBody = {
    senderId,
    request,
    companyId: agentUser.companyId!,
    sourceId: draft.branchId,
    sourceLocationId: agentUser.locationId ?? null,
    status: ParcelStatus.CREATED,
    createdBy: agentUser.sub,
    requireActiveCashierSession: false,
    parcels: [
      {
        destinationId: agentInput.destinationId,
        pickupLocationId: destination.destinationLocationId,
        receiverId,
        senderNameSnapshot: draft.senderFullname,
        receiverNameSnapshot: draft.receiverFullname,
        status: ParcelStatus.CREATED,
        parcelDetails: agentInput.parcelDetails,
        parcelContent: draft.parcelContent,
        parcelValueCedis: fromPesewas(BigInt(draft.parcelValuePsw)),
        chargeCedis,
        chargeAgentUserId: agentInput.chargeAgentUserId ?? null,
        relatedStaffId: agentInput.relatedStaffId ?? null,
        plannedToBePaidCedis,
        method,
        senderPaymentCedis: 0,
        paymentResponsibility,
        cashierUserId: agentUser.sub,
        branchId: draft.branchId,
        callSender: resolveCompletedCallSender(draft.callSender, agentInput.callSender),
        homeDeliveryRequested: agentInput.homeDeliveryRequested,
      },
    ],
  };

  return createBookingWithParcelsSvc(body, async (created, tx) => {
    const parcel = created.parcels[0];
    if (!parcel?.id) throw Conflict('Failed to create parcel from draft');

    const completed = await markSelfServiceDraftCompletedRepo(
      {
        id: draft.id,
        completedBy: agentUser.sub,
        bookingId: created.bookingId,
        parcelId: parcel.id,
        expectedUpdatedAt: draft.updatedAt,
      },
      tx,
    );
    if (!completed) throw Conflict('The draft changed. Refresh and try again.');
  });
}

export async function cancelSelfServiceDraftSvc(id: string, reason: string, agentUser: AuthUser) {
  const draft = await getOwnedDraft(id, agentUser);
  if (
    draft.status !== SelfServiceDraftStatus.PENDING &&
    (draft.status !== SelfServiceDraftStatus.CLAIMED || draft.claimedBy !== agentUser.sub)
  ) {
    throw Conflict('Only available drafts or drafts you claimed can be cancelled');
  }
  const trimmedReason = reason.trim();
  if (!trimmedReason) throw BadRequest('Cancellation reason is required');
  const cancelled = await cancelSelfServiceDraftRepo({
    id,
    companyId: agentUser.companyId!,
    cancelledBy: agentUser.sub,
    reason: trimmedReason,
    expectedStatus: draft.status,
    expectedUpdatedAt: draft.updatedAt,
  });
  if (!cancelled) throw Conflict('The draft changed. Refresh and try again.');
  return cancelled;
}
