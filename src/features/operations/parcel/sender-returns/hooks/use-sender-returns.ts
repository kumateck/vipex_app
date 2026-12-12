import { useState } from 'react';
import { toast } from 'sonner';
import ThrowErrorMessage from '@/lib/throw-error';
import { useServerTable } from '@/shared/datatable';
import type {
  SenderReturnEvidence,
  SenderReturnRow,
  SenderReturnView,
} from '@/shared/shipments/sender-return';
import {
  useDeliverSenderReturnMutation,
  useListSenderReturnsQuery,
  useReceiveSenderReturnMutation,
} from '../services/sender-returns.api';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

/** The sender-returns endpoint always returns 20 rows a page. */
export const SENDER_RETURNS_PAGE_SIZE = DEFAULT_PAGE_SIZE;
/** The endpoint rejects longer searches. */
const SEARCH_MAX_LENGTH = 255;

export function useSenderReturns(view: SenderReturnView, initialSearch: string) {
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const table = useServerTable({
    pageSize: SENDER_RETURNS_PAGE_SIZE,
    resetKey: `${view}\u0000${search}`,
  });
  const [selected, setSelected] = useState<SenderReturnRow | null>(null);
  const [receipt, setReceipt] = useState<{ id: string; duplicate: boolean } | null>(null);
  const query = useListSenderReturnsQuery(
    { view, page: table.page, search },
    { refetchOnMountOrArgChange: true, refetchOnFocus: true, refetchOnReconnect: true },
  );
  const [receive, receiving] = useReceiveSenderReturnMutation();
  const [deliver, delivering] = useDeliverSenderReturnMutation();
  const busy = receiving.isLoading || delivering.isLoading;

  async function submit(evidence: SenderReturnEvidence) {
    if (!selected || busy) return;
    try {
      if (view === 'incoming' && 'returnTag' in evidence) {
        const result = await receive({ id: selected.id, ...evidence }).unwrap();
        if (result.alreadyReceived) {
          toast.info('Return already received at source');
        } else {
          toast.success('Return received at source');
        }
      } else if ((view === 'pickup' || view === 'cashier') && 'signatureImage' in evidence) {
        const result = await deliver({
          id: selected.id,
          senderId: selected.senderId,
          senderIdentityVerified: true,
          signatureImage: evidence.signatureImage,
          view,
          principalPsw: selected.principalPsw,
          returnFeePsw: selected.returnFeePsw,
        }).unwrap();
        toast.success('Parcel delivered to sender');
        if (view === 'cashier')
          setReceipt({ id: selected.id, duplicate: Boolean(result.alreadyDelivered) });
      } else {
        return;
      }
      setSelected(null);
      table.onPageChange(1);
    } catch (error) {
      ThrowErrorMessage(error);
      void query.refetch();
    }
  }

  function applySearch(term: string) {
    if (table.page === 1 && term === search) {
      void query.refetch();
      return;
    }
    setSearch(term);
    table.onPageChange(1);
  }

  return {
    query,
    table,
    searchInput,
    /** Clearing the box shows the unfiltered list at once; typed text waits for Search. */
    setSearchInput: (raw: string) => {
      const value = raw.slice(0, SEARCH_MAX_LENGTH);
      setSearchInput(value);
      if (!value.trim() && search) applySearch('');
    },
    selected,
    setSelected,
    busy,
    receipt,
    setReceipt,
    submit,
    search: () => applySearch(searchInput.trim()),
  };
}
