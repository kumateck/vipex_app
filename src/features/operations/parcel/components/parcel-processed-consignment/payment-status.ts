import { PaymentMethod } from '@/db/schemas/enums';

export const CREDIT_PAYMENT_STATUS = { label: 'Credit', dotClassName: 'bg-indigo-500' };

export type PaymentStatusParcel = {
  chargeExemptCustomerType?: number | null;
  chargePsw: number;
  method?: number;
  plannedToBePaidPsw: number;
};

export const CONSIGNMENT_PAYMENT_STATUS_LEGEND = [
  { label: 'Exempt', dotClassName: 'bg-violet-500' },
  { label: 'Paid', dotClassName: 'bg-emerald-500' },
  CREDIT_PAYMENT_STATUS,
  { label: 'To Be Paid', dotClassName: 'bg-amber-500' },
  { label: 'Partial', dotClassName: 'bg-sky-500' },
];

export function getConsignmentPaymentStatus(parcel: PaymentStatusParcel) {
  if (parcel.chargeExemptCustomerType != null) return { dotClassName: 'bg-violet-500' };
  if (parcel.method === PaymentMethod.CREDIT) return CREDIT_PAYMENT_STATUS;
  const charge = Number(parcel.chargePsw ?? 0);
  const receiverDue = Math.max(Number(parcel.plannedToBePaidPsw ?? 0), 0);

  if (receiverDue <= 0) {
    return { dotClassName: 'bg-emerald-500' };
  }

  if (receiverDue >= charge) {
    return { dotClassName: 'bg-amber-500' };
  }

  return { dotClassName: 'bg-sky-500' };
}
