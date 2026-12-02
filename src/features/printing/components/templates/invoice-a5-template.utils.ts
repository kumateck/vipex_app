import type { ReceiptPaperFormat } from '@/shared/printing';
import type { InvoiceA5TemplateProps } from './invoice-a5-template.types';

type ReceiptPaymentState = Pick<
  InvoiceA5TemplateProps,
  'amountPaidCedis' | 'receiverToPayCedis' | 'senderPaidCedis'
>;

export function isToBePaidDeliveryReceipt({
  amountPaidCedis,
  receiverToPayCedis,
  senderPaidCedis,
}: ReceiptPaymentState) {
  return senderPaidCedis <= 0 && amountPaidCedis <= 0 && receiverToPayCedis > 0;
}

export function shouldPlaceTermsUnderNotice(
  paperFormat: ReceiptPaperFormat,
  receipt: ReceiptPaymentState & Pick<InvoiceA5TemplateProps, 'payerLabel'>,
) {
  return (
    paperFormat === 'xprinter-80mm-landscape' &&
    receipt.payerLabel === 'Sender Info' &&
    receipt.senderPaidCedis > 0 &&
    receipt.receiverToPayCedis <= 0 &&
    receipt.amountPaidCedis > 0
  );
}
