import { useCallback } from 'react';
import { useAcknowledgeStockTransferReceiptMutation } from '@/features/inventory/api';
import {
  TRANSFER_RECEIPT_MESSAGES,
  type ReceiptAcknowledgementFormValues,
  type ReceiptQuantities,
} from '../utils/receipt-acknowledgement-form';
import { toTransferReceiptBody } from '../utils/receipt-acknowledgement-body';
import type { ConversionRow } from '../utils/stock-form-units';
import { useReceiptAcknowledgementForm } from './use-receipt-acknowledgement-form';

interface StockTransferReceiveFormOptions {
  transferId: string;
  conversionRows: ConversionRow[];
  baseUnitOfMeasure: number;
  pendingAckBase: number;
}

/** Acknowledge receipt of a transfer, then return to its dispatch page. */
export function useStockTransferReceiveForm({
  transferId,
  ...quantities
}: StockTransferReceiveFormOptions) {
  const [acknowledgeTransferReceipt] = useAcknowledgeStockTransferReceiptMutation();
  const save = useCallback(
    (values: ReceiptAcknowledgementFormValues, figures: ReceiptQuantities) =>
      acknowledgeTransferReceipt({
        transferId,
        body: toTransferReceiptBody(values, figures),
      }).unwrap(),
    [acknowledgeTransferReceipt, transferId],
  );
  return useReceiptAcknowledgementForm({
    ...quantities,
    messages: TRANSFER_RECEIPT_MESSAGES,
    save,
    successMessage: 'Transfer receipt acknowledged successfully',
    redirectTo: `/inventory/stock-transfers/edit/${transferId}`,
  });
}
