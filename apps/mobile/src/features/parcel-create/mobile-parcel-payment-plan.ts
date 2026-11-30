import { PaymentMethod, PaymentResponsibility } from '@mobile/constants/payment';

export type MobilePaymentResponsibility =
  | typeof PaymentResponsibility.SENDER
  | typeof PaymentResponsibility.RECIPIENT
  | typeof PaymentResponsibility.SPLIT;

export function getInitialMobilePaymentResponsibility(
  paymentMode?: string,
): MobilePaymentResponsibility {
  return paymentMode === 'sender' ? PaymentResponsibility.SENDER : PaymentResponsibility.RECIPIENT;
}

export function buildMobileParcelPaymentPlan(
  responsibility: MobilePaymentResponsibility,
  chargeCedis: number,
  senderPartialCedis = 0,
) {
  return {
    method: PaymentMethod.CASH,
    plannedToBePaidCedis:
      responsibility === PaymentResponsibility.RECIPIENT
        ? chargeCedis
        : responsibility === PaymentResponsibility.SPLIT
          ? (Math.round(chargeCedis * 100) - Math.round(senderPartialCedis * 100)) / 100
          : 0,
    senderPaymentCedis: 0,
    paymentResponsibility: responsibility,
  };
}
