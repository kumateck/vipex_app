import type { createSelfServiceSessionToken } from './session.service';
export type PublicDraftContact = {
  fullname: string;
  phone: string;
  phone2?: string | null;
  customerId?: string | null;
};

export type PublicDraftSubmission = {
  branchId: string;
  sender: PublicDraftContact;
  receiver: PublicDraftContact;
  destinationBranchId: string;
  destinationLocationId?: string | null;
  parcelContent: string;
  parcelValueCedis: number | string;
  termsAccepted: boolean;
  termsVersion: string;
  sessionToken: string;
  requestIp?: string | null;
};

/** One receiver entry of a multiple-receiver submission. */
export type PublicGroupDraftReceiver = {
  receiver: PublicDraftContact;
  destinationBranchId: string;
  parcelContent: string;
  parcelValueCedis: number | string;
};

export type PublicGroupDraftSubmission = {
  branchId: string;
  sender: PublicDraftContact;
  receivers: PublicGroupDraftReceiver[];
  termsAccepted: boolean;
  termsVersion: string;
  sessionToken: string;
  requestIp?: string | null;
};

export type PublicDraftResult = {
  /** The single draft, or the first draft of a multiple-receiver submission. */
  draftId: string;
  /** Present for multiple-receiver submissions: every saved draft in receiver order. */
  groupId?: string;
  drafts?: Array<{ draftId: string; position: number }>;
  expiresAt: string;
  bookingsCompleted: number;
  bookingCooldownUntil?: string;
  nextSession:
    | (Awaited<ReturnType<typeof createSelfServiceSessionToken>> & { branchName: string })
    | null;
};
