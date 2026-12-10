import type { CallCenterAttempt } from '@/shared/shipments/call-center-attempt';
import type { ParcelHandoverNoteIndicator } from '@/shared/shipments/parcel-handover-note';
export type CreateBookingWithParcelsInput = {
  requestId?: string;
  senderId: string;
  nonIndividualSender?: boolean;
  status: number;
  cashierSessionId?: string | null;
  parcels: Array<{
    destinationId: string;
    pickupLocationId?: string | null;
    pickupQueueEnabled?: boolean;
    receiverId: string;
    relatedStaffId?: string | null;
    chargeAgentUserId?: string | null;
    status: number;
    parcelDetails: string;
    parcelContent: string;
    method: number;
    parcelValueCedis?: number;
    chargeCedis?: number;
    plannedToBePaidCedis?: number;
    senderPaymentCedis?: number;
    senderPaymentMethod?: number;
    paymentResponsibility?: number;
    callSender?: boolean;
    homeDeliveryRequested?: boolean;
  }>;
};

export type CreateBookingWithParcelsResponse = {
  bookingId: string;
  parcels: Array<{
    id: string;
    trackingCode: string;
    bookingCode: string;
    chargeExemptCustomerType?: number | null;
    relatedStaffNameSnapshot?: string | null;
  }>;
  payments: Array<{ id: string }>;
};

export type SenderCashierParcel = {
  id: string;
  sourceId?: string;
  sourceName?: string | null;
  sourceLocationId?: string | null;
  sourceLocationName?: string | null;
  senderId: string;
  receiverId: string;
  destinationId: string;
  destinationName?: string | null;
  pickupLocationId: string | null;
  pickupQueueEnabled?: boolean;
  pickupLocationName?: string | null;
  receivingOfficeName?: string | null;
  bookingCode: string;
  trackingCode: string;
  parcelDetails: string;
  parcelContent?: string | null;
  parcelValuePsw?: number | null;
  senderName: string | null;
  senderPhone: string | null;
  senderPhone2?: string | null;
  receiverName: string | null;
  receiverPhone: string | null;
  receiverPhone2?: string | null;
  chargeExemptCustomerType?: number | null;
  relatedStaffId?: string | null;
  relatedStaffNameSnapshot?: string | null;
  chargePsw: number;
  plannedToBePaidPsw: number;
  method?: number;
  status: number;
  callSender?: boolean;
  homeDeliveryRequested?: boolean;
  createdAt: string;
  currentHolderType?: number | null;
  currentHolderBranchId?: string | null;
  currentHolderBranchName?: string | null;
  currentHolderLocationId?: string | null;
  currentHolderLocationName?: string | null;
  currentHolderWarehouseId?: string | null;
  currentHolderWarehouseName?: string | null;
  /** Storage still owed (accrual minus storage payments and executed clearances). */
  storageChargePsw?: number;
  /** Gross storage accrued before payments and clearances. */
  storageAccruedPsw?: number;
  storageChargeDays?: number;
  storageChargeStartAt?: string | null;
};

export type ProcessedParcel = SenderCashierParcel;

export type ParcelSearchRow = ParcelHandoverNoteIndicator & {
  id: string;
  companyId: string;
  sourceId: string;
  sourceName?: string | null;
  sourceLocationId?: string | null;
  sourceLocationName?: string | null;
  destinationId: string;
  destinationName?: string | null;
  returnTag?: string | null;
  returnChargePsw?: number;
  consignmentId?: string | null;
  consignmentCode?: string | null;
  consignmentSerialForDay?: number | null;
  consignmentCreatedAt?: string | null;
  bookingId: string;
  bookingCode: string;
  trackingCode: string;
  senderId: string;
  receiverId: string;
  secondReceiverId: string | null;
  status: number;
  callCenterCalledAt?: string | null;
  callCenterAttempt?: CallCenterAttempt | null;
  parcelDetails: string;
  parcelContent: string;
  parcelValuePsw: number;
  chargeExemptCustomerType?: number | null;
  relatedStaffId?: string | null;
  relatedStaffNameSnapshot?: string | null;
  chargePsw: number;
  cardId: string | null;
  cardNumber: string | null;
  secondCardId: string | null;
  secondCardNumber: string | null;
  pickupLocationId: string | null;
  pickupQueueEnabled?: boolean;
  pickupLocationName?: string | null;
  receivingOfficeId?: string | null;
  receivingOfficeName?: string | null;
  plannedToBePaidPsw: number;
  outstandingPrincipalPsw?: number;
  paidPrincipalPsw?: number;
  senderPaidPrincipalPsw?: number;
  receiverPaidPrincipalPsw?: number;
  outstandingDeliveryFeePsw?: number;
  method: number;
  shelfPickerStaffId: string | null;
  taxReportConfirmation: boolean;
  callSender: boolean;
  homeDeliveryRequested?: boolean;
  isDeleted: boolean;
  deletedBy: string | null;
  deletedAt: string | null;
  deleteReason: string | null;
  createdBy: string | null;
  createdAt: string;
  receivedBy: string | null;
  receivedAt: string | null;
  confirmedBy: string | null;
  confirmedAt: string | null;
  updatedAt: string;
  cashierSessionId: string | null;
  bookingCreatedAt: string | null;
  senderName: string | null;
  senderPhone: string | null;
  senderPhone2?: string | null;
  receiverName: string | null;
  receiverPhone: string | null;
  receiverPhone2?: string | null;
  secondReceiverName?: string | null;
  secondReceiverPhone?: string | null;
  secondReceiverPhone2?: string | null;
  dropoffAddress?: string | null;
  riderReturnedAt?: string | null;
  deliveryFeePsw?: number | null;
  riderUserId?: string | null;
  riderName?: string | null;
  createdByName?: string | null;
  callCenterAssignedToUserId?: string | null;
  callCenterAssignedToUserName?: string | null;
  pickupQueueId?: string | null;
  pickupQueueCode?: string | null;
  pickupQueueNumber?: number | null;
  pickupQueuedAt?: string | null;
  pickupQueueEndedAt?: string | null;
  deliveredAt?: string | null;
  currentHolderType?: number | null;
  currentHolderBranchId?: string | null;
  currentHolderBranchName?: string | null;
  currentHolderLocationId?: string | null;
  currentHolderLocationName?: string | null;
  currentHolderWarehouseId?: string | null;
  currentHolderWarehouseName?: string | null;
  isParcelAgeingEligible?: boolean;
  isParcelAged?: boolean;
  ageingDays?: number | null;
  storageChargeStartAt?: string | null;
  storageChargeDays?: number;
  /** Storage still owed (accrual minus storage payments and executed clearances). */
  storageChargePsw?: number;
  /** Gross storage accrued before payments and clearances. */
  storageAccruedPsw?: number;
  storageFeePerDayPsw?: number;
  storageChargeGraceDays?: number;
  ageingThresholdMonths?: number;
};

export type CollectedAddressRow = Pick<
  ParcelSearchRow,
  'id' | 'bookingCode' | 'receiverName' | 'dropoffAddress'
> & { addressCollectedAt: string };

export type ParcelDispositionActionRow = {
  id: string;
  companyId: string;
  parcelId: string;
  actionType: number;
  warehouseId: string | null;
  warehouseName: string | null;
  notes: string | null;
  recoveredAmountPsw: number;
  performedBy: string;
  performedByName: string | null;
  performedAt: string | null;
  createdAt: string | null;
};

export type ParcelStorageWaiverRow = {
  id: string;
  companyId: string;
  parcelId: string;
  waivedAmountPsw: number;
  reason: string;
  waivedBy: string;
  waivedByName: string | null;
  waivedAt: string | null;
  accountingJournalEntryId: string | null;
  accountingPostedAt: string | null;
  createdAt: string | null;
};

export type ParcelStorageSettlement = {
  parcelId: string;
  accruedPsw: number;
  paidPsw: number;
  waivedPsw: number;
  outstandingPsw: number;
};
