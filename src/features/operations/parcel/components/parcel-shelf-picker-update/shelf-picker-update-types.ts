import type { ParcelHandoverNoteIndicator } from '@/shared/shipments/parcel-handover-note';
import type { ParcelReceivingOffice } from '@/shared/shipments/receiving-office';
import type { PaginationMeta } from '@/server/types/pagination.types';

export type StaffOption = {
  id: string;
  fullname: string;
};

export type ParcelRow = ParcelHandoverNoteIndicator &
  ParcelReceivingOffice & {
    id: string;
    bookingCode: string;
    trackingCode: string;
    receiverId: string;
    callSender?: boolean;
    homeDeliveryRequested?: boolean;
    receiverName: string | null;
    receiverPhone: string | null;
    secondReceiverName?: string | null;
    secondReceiverPhone?: string | null;
    parcelDetails: string;
    parcelContent: string;
    chargePsw: number;
    method?: number;
    paidPrincipalPsw?: number;
    plannedToBePaidPsw: number;
    status: number;
    pickerStaffId: string | null;
    pickerStaffName: string | null;
    pickupQueueNumber?: number | null;
    createdAt: string;
    receivedAt: string | null;
    storageChargePsw?: number | null;
  };

export type ShelfPickerListResponse = {
  data: ParcelRow[];
  meta: PaginationMeta;
  usePickupQueue?: boolean;
};
