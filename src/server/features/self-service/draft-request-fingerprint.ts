import { createHash } from 'node:crypto';
import type {
  PublicDraftContact,
  PublicDraftSubmission,
  PublicGroupDraftSubmission,
} from './public-draft.types';

const normalizeContact = (value: PublicDraftContact) => ({
  fullname: value.fullname.trim(),
  phone: value.phone.replace(/[()\-\s]/g, ''),
  phone2: value.phone2?.replace(/[()\-\s]/g, '') || null,
  customerId: value.customerId || null,
});

export function fingerprintPublicDraft(input: PublicDraftSubmission) {
  return createHash('sha256')
    .update(
      JSON.stringify({
        branchId: input.branchId,
        sender: normalizeContact(input.sender),
        receiver: normalizeContact(input.receiver),
        destinationBranchId: input.destinationBranchId,
        destinationLocationId: input.destinationLocationId || null,
        parcelContent: input.parcelContent.trim(),
        parcelValueCedis: Number(input.parcelValueCedis),
        termsAccepted: input.termsAccepted,
        termsVersion: input.termsVersion,
      }),
    )
    .digest('hex');
}

/** Fingerprint of a multiple-receiver submission; never equal to a single-draft fingerprint. */
export function fingerprintPublicGroupDraft(input: PublicGroupDraftSubmission) {
  return createHash('sha256')
    .update(
      JSON.stringify({
        kind: 'group',
        branchId: input.branchId,
        sender: normalizeContact(input.sender),
        receivers: input.receivers.map((entry) => ({
          receiver: normalizeContact(entry.receiver),
          destinationBranchId: entry.destinationBranchId,
          parcelContent: entry.parcelContent.trim(),
          parcelValueCedis: Number(entry.parcelValueCedis),
        })),
        termsAccepted: input.termsAccepted,
        termsVersion: input.termsVersion,
      }),
    )
    .digest('hex');
}
