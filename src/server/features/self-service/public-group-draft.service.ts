import { randomUUID } from 'node:crypto';
import { createId } from '@paralleldrive/cuid2';
import type { PublicGroupDraftSubmission } from './public-draft.types';
import { fingerprintPublicGroupDraft } from './draft-request-fingerprint';
import { readSubmittedDraft, recoverSubmittedDraft } from './submission-receipt';
import { BadRequest } from '@/server/utils/http-error';
import { SelfServiceDraftStatus } from '@/db/schemas/enums';
import { persistPublicDraft } from './persist-public-draft';
import { applySelfServiceSubmissionQuota } from './submission-quota';
import { validateSelfServiceCustomerHintSvc } from './customer-lookup.service';
import { validateSelfServiceDestinationSvc } from './destination.service';
import { validateSelfServiceSessionSvc } from './session.service';
import { SELF_SERVICE_MULTI_ENTRY_TTL_MS } from './draft-expiry';
import {
  getSelfServiceBookingBranch,
  normalizeDraftContact,
  normalizeDraftParcel,
} from './public-draft.validation';
import {
  SELF_SERVICE_TERMS_VERSION,
  hasAcceptedCurrentSelfServiceTerms,
} from '@/shared/self-service/terms';
import {
  SELF_SERVICE_MAX_RECEIVERS,
  SELF_SERVICE_MIN_GROUP_RECEIVERS,
} from '@/shared/self-service/limits';

/**
 * Saves one sender's drafts for 2–5 receivers in a single transaction: one session token,
 * one quota count and one receipt. The form only speeds up entry for the customer: each receiver
 * becomes its own draft (own destination and parcel) that staff list, claim, price and print as
 * an individual booking. These drafts wait SELF_SERVICE_MULTI_ENTRY_TTL_MS, since staff complete
 * them one at a time.
 */
export async function submitSelfServiceGroupDraftSvc(input: PublicGroupDraftSubmission) {
  if (!hasAcceptedCurrentSelfServiceTerms(input)) {
    throw BadRequest('You must accept the current Terms & Conditions before submitting');
  }
  const count = input.receivers.length;
  if (count < SELF_SERVICE_MIN_GROUP_RECEIVERS || count > SELF_SERVICE_MAX_RECEIVERS) {
    throw BadRequest(
      `Add between ${SELF_SERVICE_MIN_GROUP_RECEIVERS} and ${SELF_SERVICE_MAX_RECEIVERS} receivers`,
    );
  }

  const fingerprint = fingerprintPublicGroupDraft(input);
  const replay = await readSubmittedDraft(input.sessionToken, input.branchId, fingerprint);
  if (replay) return replay;

  try {
    await validateSelfServiceSessionSvc({
      branchId: input.branchId,
      sessionToken: input.sessionToken,
    });
  } catch (error) {
    return recoverSubmittedDraft(error, input.sessionToken, input.branchId, fingerprint);
  }
  const branch = await getSelfServiceBookingBranch(input.branchId);
  const sender = normalizeDraftContact(input.sender, 'sender');
  const entries = input.receivers.map((entry, index) => {
    const label = `receiver ${index + 1}`;
    return {
      receiver: normalizeDraftContact(entry.receiver, label),
      parcel: normalizeDraftParcel(entry.parcelContent, entry.parcelValueCedis),
      destinationBranchId: entry.destinationBranchId,
    };
  });

  // Receivers often share a destination; validate each branch once.
  const destinations = new Map(
    [...new Set(entries.map((entry) => entry.destinationBranchId))].map((destinationBranchId) => [
      destinationBranchId,
      validateSelfServiceDestinationSvc({
        sourceBranchId: branch.id,
        companyId: branch.companyId,
        destinationBranchId,
      }),
    ]),
  );
  const [senderCustomerId, receiverCustomerIds, resolvedDestinations] = await Promise.all([
    validateSelfServiceCustomerHintSvc({ companyId: branch.companyId, ...sender }),
    Promise.all(
      entries.map((entry) =>
        validateSelfServiceCustomerHintSvc({ companyId: branch.companyId, ...entry.receiver }),
      ),
    ),
    Promise.all(entries.map((entry) => destinations.get(entry.destinationBranchId)!)),
  ]);

  const now = Date.now();
  const groupId = randomUUID();
  return persistPublicDraft({
    fingerprint,
    applyQuota: (tx) =>
      applySelfServiceSubmissionQuota(tx, branch.companyId, sender.phone, input.requestIp ?? null),
    sessionToken: input.sessionToken,
    branchName: branch.name,
    drafts: entries.map((entry, index) => ({
      id: createId(),
      companyId: branch.companyId,
      branchId: branch.id,
      status: SelfServiceDraftStatus.PENDING,
      senderFullname: sender.fullname,
      senderPhone: sender.phone,
      senderPhone2: sender.phone2,
      senderCustomerId,
      receiverFullname: entry.receiver.fullname,
      receiverPhone: entry.receiver.phone,
      receiverPhone2: entry.receiver.phone2,
      receiverCustomerId: receiverCustomerIds[index] ?? null,
      destinationBranchId: resolvedDestinations[index]!.destinationBranchId,
      destinationLocationId: null,
      ...entry.parcel,
      callSender: false,
      termsVersion: SELF_SERVICE_TERMS_VERSION,
      termsAcceptedAt: new Date(now),
      expiresAt: new Date(now + SELF_SERVICE_MULTI_ENTRY_TTL_MS),
      requestIp: input.requestIp ?? null,
      groupId,
      groupPosition: index + 1,
      groupSize: count,
    })),
  });
}
