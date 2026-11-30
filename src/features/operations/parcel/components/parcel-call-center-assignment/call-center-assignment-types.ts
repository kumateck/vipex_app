import type { ParcelHandoverNoteIndicator } from '@/shared/shipments/parcel-handover-note';
import type { ParcelReceivingOffice } from '@/shared/shipments/receiving-office';

export type StaffOption = {
  id: string;
  fullname: string;
};

export type ParcelRow = ParcelHandoverNoteIndicator &
  ParcelReceivingOffice & {
    id: string;
    bookingCode: string;
    trackingCode: string;
    senderName: string | null;
    senderPhone: string | null;
    senderPhone2: string | null;
    callSender?: boolean;
    homeDeliveryRequested?: boolean;
    receiverName: string | null;
    receiverPhone: string | null;
    receiverPhone2: string | null;
    secondReceiverName?: string | null;
    secondReceiverPhone?: string | null;
    parcelDetails: string;
    parcelContent: string;
    status: number;
    chargePsw: number;
    paidPrincipalPsw?: number;
    plannedToBePaidPsw: number;
    callCenterAssignedToUserId: string | null;
    callCenterAssignedToUserName: string | null;
    createdAt: string;
    receivedAt: string | null;
    storageChargePsw?: number | null;
  };

export const EMPTY_META = {
  total: 0,
  page: 1,
  pageSize: 20,
  pageCount: 0,
};
