export type SenderReturnView =
  | 'incoming'
  | 'received'
  | 'pickup'
  | 'cashier'
  | 'cashier-history'
  | 'history';

export type SenderReturnRow = {
  id: string;
  bookingCode: string;
  trackingCode: string;
  returnTag: string;
  senderId: string;
  senderName: string;
  senderTelephone: string | null;
  sourceName: string;
  destinationName: string;
  parcelDetails: string;
  arrivedAt: string | null;
  deliveredAt: string | null;
  principalPsw: number;
  returnFeePsw: number;
};

export type SenderReturnReceipt = {
  bookingCode: string;
  trackingCode: string;
  receiptReference: string;
  senderName: string;
  senderTelephone: string | null;
  parcelDetails: string;
  companyName: string;
  sourceName: string;
  cashierName: string;
  collectedAt: string;
  principalPsw: number;
  returnFeePsw: number;
};
