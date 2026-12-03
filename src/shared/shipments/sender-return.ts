export type SenderReturnView = 'incoming' | 'received' | 'pickup' | 'cashier' | 'history';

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
