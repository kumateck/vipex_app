import { formatDateTime } from '@/lib/dates';
import type { ProcessedParcel } from '../../api/parcel.api';
import type { ReceiptPrintData } from '../parcel-receipt.types';

export const ALL_VALUE = '__all__';
export const CONSIGNMENT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100, 200];
export const CONSIGNMENT_PAGE_SIZE = 50;

export function formatProcessedDate(isoDate: string) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '-';
  return formatDateTime(date);
}

export function getTodayDateOnlyLocal() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toReceiptPrintData(
  parcel: ProcessedParcel,
  destinationBranchName: string,
): ReceiptPrintData {
  const totalChargeCedis = Number(parcel.chargePsw ?? 0) / 100;
  const receiverToPayCedis = Number(parcel.plannedToBePaidPsw ?? 0) / 100;
  const senderPaidCedis = Math.max(totalChargeCedis - receiverToPayCedis, 0);
  const amountPaidCedis = senderPaidCedis;

  return {
    bookingCode: parcel.bookingCode ?? '-',
    trackingCode: parcel.trackingCode ?? '-',
    callSender: parcel.callSender,
    homeDeliveryRequested: parcel.homeDeliveryRequested,
    sourceBranchName: parcel.sourceName,
    parcelDetails: parcel.parcelDetails ?? '-',
    parcelContent: parcel.parcelContent ?? null,
    parcelValueCedis:
      parcel.parcelValuePsw === null || parcel.parcelValuePsw === undefined
        ? null
        : Number(parcel.parcelValuePsw) / 100,
    senderName: parcel.senderName ?? '-',
    senderTelephone: parcel.senderPhone ?? '-',
    senderTelephone2: parcel.senderPhone2 ?? null,
    receiverName: parcel.receiverName ?? '-',
    receiverTelephone: parcel.receiverPhone ?? '-',
    receiverTelephone2: parcel.receiverPhone2 ?? null,
    destinationBranchName,
    destinationLocationName: parcel.pickupLocationName ?? '-',
    totalChargeCedis,
    senderPaidCedis,
    receiverToPayCedis,
    amountPaidCedis,
    issuedAt: parcel.createdAt ?? new Date().toISOString(),
  };
}
