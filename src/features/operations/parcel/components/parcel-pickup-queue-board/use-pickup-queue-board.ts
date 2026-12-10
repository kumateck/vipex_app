import { useCallback } from 'react';
import { useGetBranchOperationsSettingsQuery } from '@/features/branches/api/branches.api';
import { useClientSearch } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import { useListPickupQueueCardsQuery } from '../../api/parcel.api';
import type { PickupQueueCard } from '../../api/parcel.api';
import { useLivePickupQueue } from '../../hooks/use-live-pickup-queue';
import { useParcelSecondReceiver } from '../../hooks';

const cardText = (card: PickupQueueCard) =>
  [card.queueCode, card.queueNumber, card.bookingCode, card.receiverName, card.receiverPhone]
    .filter((value) => value !== null && value !== undefined)
    .join(' ');

/** Queue cards for one payment bucket at the user's branch, with live updates and search. */
export function usePickupQueueBoard(paymentBucket: 'SP' | 'TP') {
  const user = useAuthStore((state) => state.user);
  const branchId = user?.branch?.id ?? null;
  const { data: currentBranch } = useGetBranchOperationsSettingsQuery(branchId ?? '', {
    skip: !branchId,
  });
  const isPickupQueueEnabled = currentBranch?.usePickupQueue ?? false;
  const {
    data: queueCards = [],
    isLoading,
    error,
    refetch,
  } = useListPickupQueueCardsQuery(
    { branchId: branchId ?? '', paymentBucket },
    { skip: !branchId || !isPickupQueueEnabled },
  );
  const isLive = useLivePickupQueue(refetch, Boolean(branchId && isPickupQueueEnabled));
  const refresh = useCallback(() => void refetch(), [refetch]);
  const secondReceiver = useParcelSecondReceiver(refresh);
  // The next card to call comes from the whole queue, not the searched cards.
  const nextCard = queueCards.find((card) => !card.holdComment);
  const onHold = queueCards.filter((card) => card.holdComment).length;
  const search = useClientSearch(queueCards, cardText);
  return {
    isPickupQueueEnabled,
    isLive,
    isLoading,
    error,
    refresh,
    secondReceiver,
    queueCards,
    cards: search.rows,
    search,
    nextId: nextCard?.id,
    summary: [
      { label: 'In queue', value: queueCards.length },
      { label: 'Next to call', value: nextCard?.queueCode ?? '-', tone: 'info' as const },
      { label: 'On hold', value: onHold, tone: onHold ? ('warning' as const) : undefined },
    ],
  };
}
