export type CustomerLookupResult = {
  id: string;
  fullname: string;
  customerType?: number;
  hasBookingMerge?: boolean;
  telephone?: string | null;
  telephone2?: string | null;
};

export type BranchOption = {
  id: string;
  name: string;
  type: number;
};

export type LocationOption = {
  id: string;
  name: string;
  branchId: string;
};

export type CreateBookingWithParcelsInput = {
  requestId?: string;
  senderId: string;
  nonIndividualSender?: boolean;
  status: number;
  deferSenderCashierCompletion?: boolean;
  completeToBePaid?: boolean;
  parcels: Array<{
    destinationId: string;
    pickupLocationId: string;
    receiverId: string;
    status: number;
    parcelDetails: string;
    parcelContent: string;
    method: number;
    parcelValueCedis?: number;
    chargeCedis?: number;
    chargeAgentUserId?: string | null;
    relatedStaffId?: string | null;
    plannedToBePaidCedis?: number;
    senderPaymentCedis?: number;
    paymentResponsibility?: number;
    callSender?: boolean;
    homeDeliveryRequested?: boolean;
  }>;
};

export type CreateBookingWithParcelsResponse = {
  bookingId: string;
  parcels: Array<{ id: string; trackingCode: string; bookingCode: string }>;
  payments: Array<{ id: string }>;
};
