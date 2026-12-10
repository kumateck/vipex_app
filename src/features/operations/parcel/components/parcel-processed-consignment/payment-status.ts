import { PaymentMethod } from '@/db/schemas/enums';

export const CREDIT_PAYMENT_STATUS = { label: 'Credit', dotClassName: 'bg-status-accent-solid' };

export type PaymentStatusParcel = {
  chargeExemptCustomerType?: number | null;
  chargePsw: number;
  method?: number;
  plannedToBePaidPsw: number;
};

export const CONSIGNMENT_PAYMENT_STATUS_LEGEND = [
  { label: 'Exempt', dotClassName: 'bg-status-accent-solid' },
  { label: 'Paid', dotClassName: 'bg-status-success-solid' },
  CREDIT_PAYMENT_STATUS,
  { label: 'To Be Paid', dotClassName: 'bg-status-warning-solid' },
  { label: 'Partial', dotClassName: 'bg-status-info-solid' },
];

export function getConsignmentPaymentStatus(parcel: PaymentStatusParcel) {
  if (parcel.chargeExemptCustomerType != null) return { dotClassName: 'bg-status-accent-solid' };
  if (parcel.method === PaymentMethod.CREDIT) return CREDIT_PAYMENT_STATUS;
  const charge = Number(parcel.chargePsw ?? 0);
  const receiverDue = Math.max(Number(parcel.plannedToBePaidPsw ?? 0), 0);

  if (receiverDue <= 0) {
    return { dotClassName: 'bg-status-success-solid' };
  }

  if (receiverDue >= charge) {
    return { dotClassName: 'bg-status-warning-solid' };
  }

  return { dotClassName: 'bg-status-info-solid' };
}
