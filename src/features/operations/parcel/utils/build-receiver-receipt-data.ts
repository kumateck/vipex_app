import type { ParcelSearchRow } from '../api/parcel.api';
import type { ReceiptPrintData } from '../components/parcel-receipt.types';

type ReceiverTaxBreakdown = {
  vatCedis: number;
  getfundCedis: number;
  nhilCedis: number;
  covidCedis: number;
  taxTotalCedis: number;
  taxComponentKeys?: string[];
};

export type ReceiverReceiptParcel = Pick<
  ParcelSearchRow,
  | 'chargeExemptCustomerType'
  | 'relatedStaffNameSnapshot'
  | 'bookingCode'
  | 'trackingCode'
  | 'callSender'
  | 'homeDeliveryRequested'
  | 'sourceName'
  | 'parcelDetails'
  | 'parcelContent'
  | 'parcelValuePsw'
  | 'senderName'
  | 'senderPhone'
  | 'senderPhone2'
  | 'receiverName'
  | 'receiverPhone'
  | 'receiverPhone2'
>;

type BuildReceiverReceiptDataArgs = {
  parcel: ReceiverReceiptParcel;
  receivedByName: string;
  destinationBranchName: string;
  destinationLocationName: string;
  totalChargeCedis: number;
  senderPaidCedis: number;
  receiverPaidCedis: number;
  storageChargeCedis?: number;
  taxBreakdown?: ReceiverTaxBreakdown;
};

export function buildReceiverReceiptData({
  parcel,
  receivedByName,
  destinationBranchName,
  destinationLocationName,
  totalChargeCedis,
  senderPaidCedis,
  receiverPaidCedis,
  storageChargeCedis = 0,
  taxBreakdown,
}: BuildReceiverReceiptDataArgs): ReceiptPrintData {
  return {
    chargeExemptCustomerType: parcel.chargeExemptCustomerType,
    relatedStaffNameSnapshot: parcel.relatedStaffNameSnapshot,
    bookingCode: parcel.bookingCode,
    trackingCode: parcel.trackingCode,
    callSender: parcel.callSender,
    homeDeliveryRequested: parcel.homeDeliveryRequested,
    sourceBranchName: parcel.sourceName,
    parcelDetails: parcel.parcelDetails,
    parcelContent: parcel.parcelContent,
    parcelValueCedis: Number(parcel.parcelValuePsw ?? 0) / 100,
    receivedByName,
    payerType: 'receiver',
    payerName: parcel.receiverName ?? '-',
    payerTelephone: parcel.receiverPhone ?? '-',
    payerTelephone2: parcel.receiverPhone2 ?? null,
    senderName: parcel.senderName ?? '-',
    senderTelephone: parcel.senderPhone ?? '-',
    senderTelephone2: parcel.senderPhone2 ?? null,
    receiverName: parcel.receiverName ?? '-',
    receiverTelephone: parcel.receiverPhone ?? '-',
    receiverTelephone2: parcel.receiverPhone2 ?? null,
    destinationBranchName,
    destinationLocationName,
    totalChargeCedis,
    senderPaidCedis,
    receiverToPayCedis: 0,
    amountPaidCedis: receiverPaidCedis + storageChargeCedis,
    storageChargeCedis,
    issuedAt: new Date().toISOString(),
    taxBreakdown,
  };
}
