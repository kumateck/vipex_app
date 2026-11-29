import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import type { PendingReceiverHandoverRow } from '@/shared/shipments/receiver-cashier-signature';
import { useCaptureReceiverHandoverMutation } from '../services';

export function useWacomHandoverCapture() {
  const [save, { isLoading }] = useCaptureReceiverHandoverMutation();

  async function capture(row: PendingReceiverHandoverRow, signatureImage: string) {
    try {
      await save({
        parcelId: row.id,
        handoverId: row.handoverId,
        signature: { source: 'wacom', signatureImage },
      }).unwrap();
      toast.success('Signature saved. The parcel is ready to confirm.');
    } catch (error) {
      throw new Error(getErrorMessage(error, '') || 'Could not save the Wacom signature.');
    }
  }

  return { capture, isLoading };
}
