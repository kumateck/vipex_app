import { useState } from 'react';
import { toast } from 'sonner';
import ThrowErrorMessage from '@/lib/throw-error';
import type { SenderReturnRow, SenderReturnView } from '@/shared/shipments/sender-return';
import {
  useDeliverSenderReturnMutation,
  useListSenderReturnsQuery,
  useReceiveSenderReturnMutation,
} from '../services/sender-returns.api';

export function useSenderReturns(view: SenderReturnView, initialSearch: string) {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const [selected, setSelected] = useState<SenderReturnRow | null>(null);
  const [receipt, setReceipt] = useState<{ id: string; duplicate: boolean } | null>(null);
  const query = useListSenderReturnsQuery(
    { view, page, search },
    { refetchOnMountOrArgChange: true, refetchOnFocus: true, refetchOnReconnect: true },
  );
  const [receive, receiving] = useReceiveSenderReturnMutation();
  const [deliver, delivering] = useDeliverSenderReturnMutation();
  const busy = receiving.isLoading || delivering.isLoading;

  async function submit(evidence: { returnTag: string; signatureImage: string }) {
    if (!selected || busy || (view !== 'incoming' && view !== 'pickup' && view !== 'cashier'))
      return;
    try {
      if (view === 'incoming') {
        await receive({ id: selected.id, returnTag: evidence.returnTag }).unwrap();
        toast.success('Return received at source');
      } else {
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
      }
      setSelected(null);
      setPage(1);
    } catch (error) {
      ThrowErrorMessage(error);
      void query.refetch();
    }
  }

  return {
    query,
    page,
    setPage,
    searchInput,
    setSearchInput,
    selected,
    setSelected,
    busy,
    receipt,
    setReceipt,
    submit,
    search: () => {
      const term = searchInput.trim();
      if (page === 1 && term === search) {
        void query.refetch();
        return;
      }
      setSearch(term);
      setPage(1);
    },
  };
}
