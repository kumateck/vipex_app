import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import type {
  ReceiptAcknowledgementFormValues,
  ReceiptQuantities,
} from './receipt-acknowledgement-form';
import type { ConversionRow } from './stock-form-units';

/** Body of `POST .../stock-transfers/:id/acknowledge-receipt`, as the old form sent it. */
export function toTransferReceiptBody(
  values: ReceiptAcknowledgementFormValues,
  quantities: ReceiptQuantities,
) {
  return {
    acceptedQuantity: String(quantities.netBase),
    damagedQuantity: quantities.damagedBase > 0 ? String(quantities.damagedBase) : undefined,
    missingQuantity: quantities.missingBase > 0 ? String(quantities.missingBase) : undefined,
    notes: values.notes || undefined,
  };
}

/** Body of the request line acknowledgement; damaged and missing go into the notes. */
export function toRequestLineAcknowledgeBody(
  lineId: string,
  values: ReceiptAcknowledgementFormValues,
  quantities: ReceiptQuantities,
  conversionRows: ConversionRow[],
) {
  const { damagedBase, missingBase } = quantities;
  const varianceNote =
    damagedBase > 0 || missingBase > 0
      ? `Variance: damaged ${formatBaseQuantityWithBestUnits(String(damagedBase), conversionRows)}, missing ${formatBaseQuantityWithBestUnits(String(missingBase), conversionRows)}`
      : '';
  const notes = [values.notes ?? '', varianceNote].filter(Boolean).join('\n');
  return {
    lineId,
    acknowledgedQuantity: String(quantities.netBase),
    notes: notes || undefined,
  };
}
