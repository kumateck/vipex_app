export type SelfServiceDraft = {
  id: string;
  branchId: string;
  status: number;
  senderCustomerType?: number;
  receiverCustomerType?: number;
  senderFullname: string;
  senderPhone: string;
  senderPhone2: string | null;
  receiverFullname: string;
  receiverPhone: string;
  receiverPhone2: string | null;
  destinationBranchId: string | null;
  destinationLocationId: string | null;
  parcelContent: string;
  parcelValuePsw: number;
  callSender: boolean;
  /** Set for drafts saved together by one multiple-receiver submission. */
  groupId?: string | null;
  groupPosition?: number | null;
  groupSize?: number | null;
  expiresAt: string;
  claimedBy: string | null;
  claimedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CompleteSelfServiceDraftInput = {
  id: string;
  destinationId: string;
  pickupLocationId: string;
  parcelDetails: string;
  chargeCedis: string;
  chargeAgentUserId?: string | null;
  relatedStaffId?: string | null;
  paymentResponsibility: 'SENDER' | 'RECEIVER' | 'SPLIT';
  senderSettlementMode: 'PAY_NOW';
  senderPartialPaymentCedis: string | null;
  callSender?: boolean;
  homeDeliveryRequested?: boolean;
};

export type CompleteSelfServiceDraftResponse = {
  bookingId: string;
  parcels: Array<{ id: string; trackingCode: string; bookingCode: string }>;
};

export type CompletedSelfServiceBooking = {
  draft: SelfServiceDraft;
  input: CompleteSelfServiceDraftInput;
  result: CompleteSelfServiceDraftResponse;
};

export type SelfServiceContactInput = { fullname: string; phone: string; phone2: string | null };

export type UpdateSelfServiceDraftInput = {
  id: string;
  expectedUpdatedAt: string;
  sender: SelfServiceContactInput;
  receiver: SelfServiceContactInput;
  destinationBranchId: string;
  destinationLocationId: string;
  parcelContent: string;
  parcelValueCedis: string;
};
