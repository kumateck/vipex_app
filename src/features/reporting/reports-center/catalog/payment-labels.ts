import { CustomerType, Payer, PaymentComponent } from '@/db/schemas/enums';

export { PAYMENT_METHOD_LABELS } from '../../components/daily-cashier-sales/daily-cashier-sales-constants';

export const CUSTOMER_TYPE_LABELS: Record<number, string> = {
  [CustomerType.INDIVIDUAL]: 'Individual',
  [CustomerType.BUSINESS]: 'Business',
  [CustomerType.FAMILY]: 'Family',
  [CustomerType.FRIENDS]: 'Friends',
  [CustomerType.DIRECTOR]: 'Director',
  [CustomerType.STAFF]: 'Staff',
};

export const PAYER_LABELS: Record<number, string> = {
  [Payer.SENDER]: 'Sender',
  [Payer.RECIPIENT]: 'Receiver',
};

export const PAYMENT_COMPONENT_LABELS: Record<number, string> = {
  [PaymentComponent.PRINCIPAL]: 'Parcel charge',
  [PaymentComponent.DELIVERY_FEE]: 'Delivery fee',
  [PaymentComponent.OTHER]: 'Other',
};
