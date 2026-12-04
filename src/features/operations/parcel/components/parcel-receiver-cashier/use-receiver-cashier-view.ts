import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ParcelStatus } from '@/db/schemas/enums';
import type { ReceiverCashierView } from './receiver-cashier-tabs';

export function useReceiverCashierView(setStatus: (status: number) => void) {
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<ReceiverCashierView>('awaiting');
  const senderReturnSearch = params.get('senderReturn')?.trim().slice(0, 255) ?? '';
  const view = senderReturnSearch ? 'returns' : tab;

  const changeView = useCallback(
    (next: ReceiverCashierView) => {
      setTab(next);
      setStatus(
        next === 'delivered' ? ParcelStatus.DELIVERED_BY_OFFICE : ParcelStatus.AWAITING_PICKUP,
      );
      if (senderReturnSearch) {
        setParams(
          (previous) => {
            const updated = new URLSearchParams(previous);
            updated.delete('senderReturn');
            return updated;
          },
          { replace: true },
        );
      }
    },
    [senderReturnSearch, setParams, setStatus],
  );

  return { view, senderReturnSearch, changeView };
}
