import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { useReceiptReprintTax } from '../../hooks';
import type { ProcessedParcel } from '../../api/parcel.api';
import type { ReceiptPrintData } from '../parcel-receipt.types';
import { toReceiptPrintData } from './processed-consignment-utils';

/** Sticker / receipt reprint for a processed parcel (the receipt loads its recorded tax first). */
export function useProcessedParcelReprint(branchNameById: Map<string, string>) {
  const loadReceiptReprintTax = useReceiptReprintTax();
  const [data, setData] = useState<ReceiptPrintData | null>(null);
  const [selection, setSelection] = useState<'sticker' | 'invoice'>('sticker');
  const [stickerCopies, setStickerCopies] = useState(1);

  const queue = useCallback(
    async (parcel: ProcessedParcel, nextSelection: 'sticker' | 'invoice', copies = 1) => {
      const destinationName =
        parcel.destinationName ?? branchNameById.get(parcel.destinationId) ?? '-';
      let receipt = toReceiptPrintData(parcel, destinationName);
      if (nextSelection === 'invoice') {
        try {
          receipt = await loadReceiptReprintTax(parcel.id, receipt);
        } catch {
          toast.error('Could not load recorded tax breakdown; receipt reprint cancelled');
          return;
        }
      }
      setSelection(nextSelection);
      setStickerCopies(copies);
      setData(receipt);
    },
    [branchNameById, loadReceiptReprintTax],
  );

  return { data, selection, stickerCopies, queue, clear: () => setData(null) };
}
