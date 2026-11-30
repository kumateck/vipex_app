import type { VerifiedStickerPayment } from '@/shared/printing';

export type PaymentResponsibility = 'SENDER' | 'RECEIVER' | 'SPLIT';
export type SenderSettlementMode = 'PAY_NOW' | 'CREDIT';

export type CustomerFormValues = {
  telephone: string;
  telephone2: string;
  customerId: string;
  customerType?: number;
  fullname: string;
};

export type ParcelFormValues = {
  destinationBranchId: string;
  destinationLocationId: string;
  destinationLocationName: string;
  parcelDetails: string;
  parcelContent: string;
  parcelValue: string;
  charge: string;
  chargeAgentUserId: string;
  relatedStaffId?: string;
  paymentResponsibility: PaymentResponsibility;
  senderSettlementMode: SenderSettlementMode;
  senderPartialPayment: string;
  callSender: boolean;
  homeDeliveryRequested?: boolean;
  receiver: CustomerFormValues;
};

export type ParcelBookingFormValues = {
  sender: CustomerFormValues;
  status: number | null;
  parcels: ParcelFormValues[];
};

export type ReceiptSummary = {
  bookingId: string;
  /** Booking customer; used to offer digital receipt delivery. */
  senderId?: string;
  parcels: Array<{
    parcelId?: string;
    chargeExemptCustomerType?: number | null;
    relatedStaffNameSnapshot?: string | null;
    bookingCode: string;
    trackingCode: string;
    callSender?: boolean;
    homeDeliveryRequested?: boolean;
    sourceBranchName?: string | null;
    settlementMode?: 'CREDIT';
    parcelDetails: string;
    parcelContent?: string | null;
    parcelValueCedis?: number | null;
    senderName: string;
    senderTelephone: string;
    senderTelephone2?: string | null;
    receiverName: string;
    receiverTelephone: string;
    receiverTelephone2?: string | null;
    destinationBranchName: string;
    destinationLocationName: string;
    totalChargeCedis: number;
    senderPaidCedis: number;
    receiverToPayCedis: number;
    amountPaidCedis?: number;
    confirmedStickerPayment?: VerifiedStickerPayment;
    issuedAt: string;
    taxBreakdown?: {
      vatCedis: number;
      getfundCedis: number;
      nhilCedis: number;
      covidCedis?: number;
      taxTotalCedis: number;
    };
  }>;
};

export type PendingSenderPaymentParcel = ReceiptSummary['parcels'][number] & {
  parcelId: string;
  senderDueCedis: number;
};
