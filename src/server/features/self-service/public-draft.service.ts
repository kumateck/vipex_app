import type { PublicDraftSubmission } from './public-draft.types';
import { fingerprintPublicDraft } from './draft-request-fingerprint';
import { readSubmittedDraft, recoverSubmittedDraft } from './submission-receipt';
import { BadRequest } from '@/server/utils/http-error';
import { SelfServiceDraftStatus } from '@/db/schemas/enums';
import { persistPublicDraft } from './persist-public-draft';
import { applySelfServiceSubmissionQuota } from './submission-quota';
import { validateSelfServiceCustomerHintSvc } from './customer-lookup.service';
import { validateSelfServiceDestinationSvc } from './destination.service';
import { validateSelfServiceSessionSvc } from './session.service';
import {
  getSelfServiceBookingBranch,
  normalizeDraftContact,
  normalizeDraftParcel,
} from './public-draft.validation';
import {
  SELF_SERVICE_TERMS_VERSION,
  hasAcceptedCurrentSelfServiceTerms,
} from '@/shared/self-service/terms';

// A one-entry draft waits this long for staff; then the sweep marks it Expired (see draft-expiry.ts).
export const SELF_SERVICE_DRAFT_TTL_MS = 60 * 60 * 1000;

export async function getSelfServiceBranchInfoSvc(input: {
  branchId: string;
  sessionToken: string;
}) {
  await validateSelfServiceSessionSvc(input);
  const branch = await getSelfServiceBookingBranch(input.branchId);
  return { branchId: branch.id, branchName: branch.name };
}

export async function submitSelfServiceDraftSvc(input: PublicDraftSubmission) {
  if (!hasAcceptedCurrentSelfServiceTerms(input)) {
    throw BadRequest('You must accept the current Terms & Conditions before submitting');
  }

  const fingerprint = fingerprintPublicDraft(input);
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
  const receiver = normalizeDraftContact(input.receiver, 'receiver', { digitsOnly: false });
  const parcel = normalizeDraftParcel(input.parcelContent, input.parcelValueCedis);

  const [senderCustomerId, receiverCustomerId, destination] = await Promise.all([
    validateSelfServiceCustomerHintSvc({ companyId: branch.companyId, ...sender }),
    validateSelfServiceCustomerHintSvc({ companyId: branch.companyId, ...receiver }),
    validateSelfServiceDestinationSvc({
      sourceBranchId: branch.id,
      companyId: branch.companyId,
      destinationBranchId: input.destinationBranchId,
      destinationLocationId: input.destinationLocationId,
      firstReceivingLocationOnly: Boolean(input.destinationLocationId),
    }),
  ]);

  const now = Date.now();
  return persistPublicDraft({
    fingerprint,
    applyQuota: (tx) =>
      applySelfServiceSubmissionQuota(tx, branch.companyId, sender.phone, input.requestIp ?? null),
    sessionToken: input.sessionToken,
    branchName: branch.name,
    drafts: [
      {
        companyId: branch.companyId,
        branchId: branch.id,
        status: SelfServiceDraftStatus.PENDING,
        senderFullname: sender.fullname,
        senderPhone: sender.phone,
        senderPhone2: sender.phone2,
        senderCustomerId,
        receiverFullname: receiver.fullname,
        receiverPhone: receiver.phone,
        receiverPhone2: receiver.phone2,
        receiverCustomerId,
        destinationBranchId: destination.destinationBranchId,
        destinationLocationId: destination.destinationLocationId,
        ...parcel,
        // Customers no longer choose CS; staff set it when completing the draft.
        callSender: false,
        termsVersion: SELF_SERVICE_TERMS_VERSION,
        termsAcceptedAt: new Date(now),
        expiresAt: new Date(now + SELF_SERVICE_DRAFT_TTL_MS),
        requestIp: input.requestIp ?? null,
      },
    ],
  });
}
