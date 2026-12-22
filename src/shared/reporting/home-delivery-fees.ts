/** Filters of the Home Delivery Fee Charges report; leaving one out means all. */
export const HOME_DELIVERY_STATUS_LABELS = {
  completed: 'Completed',
  'awaiting-cashier': 'Awaiting cashier',
} as const;
export type HomeDeliveryStatus = keyof typeof HOME_DELIVERY_STATUS_LABELS;

export const DELIVERY_FEE_CHARGE_LABELS = {
  'with-fee': 'With fee',
  'no-fee': 'No fee',
} as const;
export type DeliveryFeeCharge = keyof typeof DELIVERY_FEE_CHARGE_LABELS;
