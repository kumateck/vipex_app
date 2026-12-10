import { useCallback } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useAcceptProcurementSupplierQuoteMutation } from '../api/procurement.api';

/** Accepts a supplier quote with the same messages as before. */
export function useAcceptSupplierQuote() {
  const [acceptQuote, { isLoading }] = useAcceptProcurementSupplierQuoteMutation();
  const accept = useCallback(
    async (id: string) => {
      try {
        await acceptQuote({ id }).unwrap();
        toast.success('Quote accepted');
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Failed to accept quote');
      }
    },
    [acceptQuote],
  );
  return { accept, accepting: isLoading };
}
