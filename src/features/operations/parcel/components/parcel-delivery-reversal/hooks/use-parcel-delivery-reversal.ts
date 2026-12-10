import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useServerTable } from '@/shared/datatable';
import {
  useListDeliveryReversalCandidatesQuery,
  useReverseParcelDeliveryMutation,
} from '../../../api/parcel.api';

/** Delivered parcels that can be unconfirmed: submit search over the parcel list, plus reversal. */
export function useParcelDeliveryReversal() {
  const table = useServerTable({ pageSize: 20, searchMode: 'submit' });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const result = useListDeliveryReversalCandidatesQuery({
    page: table.page,
    pageSize: table.pageSize,
    search: table.request.search ?? '',
  });
  const [reverseDelivery, { isLoading: isSaving }] = useReverseParcelDeliveryMutation();

  async function confirm() {
    if (!selectedId || reason.trim().length < 5) return;
    try {
      await reverseDelivery({ id: selectedId, reason: reason.trim() }).unwrap();
      toast.success('Delivery confirmation reversed.');
      setSelectedId(null);
      setReason('');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return {
    table,
    result,
    selectedId,
    setSelectedId,
    reason,
    setReason,
    confirm,
    isSaving,
  };
}
