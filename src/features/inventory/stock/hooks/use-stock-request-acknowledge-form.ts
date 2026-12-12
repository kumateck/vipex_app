import { useCallback } from 'react';
import { useAcknowledgeStockRequestLineMutation } from '@/features/inventory/api';
import {
  REQUEST_RECEIPT_MESSAGES,
  type ReceiptAcknowledgementFormValues,
  type ReceiptQuantities,
} from '../utils/receipt-acknowledgement-form';
import { toRequestLineAcknowledgeBody } from '../utils/receipt-acknowledgement-body';
import type { ConversionRow } from '../utils/stock-form-units';
import { useReceiptAcknowledgementForm } from './use-receipt-acknowledgement-form';

interface StockRequestAcknowledgeFormOptions {
  requestId: string;
  lineId: string;
  conversionRows: ConversionRow[];
  baseUnitOfMeasure: number;
  pendingAckBase: number;
}

/** Acknowledge receipt of one request line, then return to the request. */
export function useStockRequestAcknowledgeForm({
  requestId,
  lineId,
  ...quantities
}: StockRequestAcknowledgeFormOptions) {
  const [acknowledgeLine] = useAcknowledgeStockRequestLineMutation();
  const { conversionRows } = quantities;
  const save = useCallback(
    (values: ReceiptAcknowledgementFormValues, figures: ReceiptQuantities) =>
      acknowledgeLine({
        requestId,
        body: toRequestLineAcknowledgeBody(lineId, values, figures, conversionRows),
      }).unwrap(),
    [acknowledgeLine, conversionRows, lineId, requestId],
  );
  return useReceiptAcknowledgementForm({
    ...quantities,
    messages: REQUEST_RECEIPT_MESSAGES,
    save,
    successMessage: 'Request line acknowledged successfully',
    redirectTo: `/inventory/stock-requests/receive/${requestId}`,
  });
}
