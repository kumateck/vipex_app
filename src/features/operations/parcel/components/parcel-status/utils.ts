import { formatDateTime } from '@/lib/date';
import { ParcelStatus, PaymentMethod } from '@/db/schemas/enums';
import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';
import type { ParcelSearchRow } from '../../api/parcel.api';

export type CallQueuePayment = Pick<
  ParcelSearchRow,
  'chargeExemptCustomerType' | 'method' | 'outstandingPrincipalPsw' | 'plannedToBePaidPsw'
>;

export function callQueueStatusLabel(status: number) {
  const label = parcelStatusLabel(status);
  if (status === ParcelStatus.AWAITING_PICKUP) return `${label} (Office Pickup)`;
  if (status === ParcelStatus.DISPATCHED) return `${label} (Home Delivery)`;
  return label;
}

export function formatCurrency(amountPsw: number) {
  return `GHS ${(amountPsw / 100).toFixed(2)}`;
}

export function formatCallQueuePayment(parcel: CallQueuePayment) {
  if (parcel.chargeExemptCustomerType != null) return 'Exempt';
  if (parcel.method === PaymentMethod.CREDIT) return 'Credit';
  const balance = parcel.outstandingPrincipalPsw ?? parcel.plannedToBePaidPsw;
  return balance > 0 ? `To Be Paid · ${formatCurrency(balance)}` : 'Paid';
}

export function formatPhones(primary?: string | null, secondary?: string | null) {
  const phones = [primary, secondary].filter((value): value is string => Boolean(value?.trim()));
  return phones.length ? phones.join(', ') : '-';
}

export function formatReceivedAt(value?: string | null) {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : formatDateTime(date);
}
