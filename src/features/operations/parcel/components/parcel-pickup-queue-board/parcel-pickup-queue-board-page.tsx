import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ParcelStatus } from '@/db/schemas/enums';
import { FilterBar, PageError, PageHeader, PageShell, SummaryStrip } from '@/shared/layout';
import type { PickupQueueCard } from '../../api/parcel.api';
import { ParcelSecondReceiverDialog } from '../../dialogs';
import { QueueBoardCard } from './queue-board-card';
import { usePickupQueueBoard } from './use-pickup-queue-board';

const notice = 'text-muted-foreground rounded-lg border p-card text-sm';

/** Live pickup queue board for sender-paid or receiver-pays parcels (page shell template). */
export function ParcelPickupQueueBoardPage({
  paymentBucket,
  title,
  description,
}: {
  paymentBucket: 'SP' | 'TP';
  title: string;
  description: string;
}) {
  const navigate = useNavigate();
  const board = usePickupQueueBoard(paymentBucket);
  const { secondReceiver, isPickupQueueEnabled: enabled } = board;
  const openSecondReceiver = secondReceiver.canManage
    ? (card: PickupQueueCard) =>
        secondReceiver.open({
          id: card.parcelId,
          bookingCode: card.bookingCode,
          status: card.parcelStatus ?? ParcelStatus.AWAITING_PICKUP,
          receiverName: card.receiverName,
          receiverPhone: card.receiverPhone,
        })
    : undefined;
  const liveNote = enabled
    ? board.isLive
      ? ' · Live updates on'
      : ' · Automatic refresh fallback'
    : '';
  return (
    <PageShell>
      <PageHeader
        title={title}
        description={`${description}${liveNote}`}
        actions={
          <Button variant="outline" onClick={board.refresh} disabled={board.isLoading || !enabled}>
            Refresh
          </Button>
        }
      />
      {!enabled ? (
        <div className={notice}>
          No receiving location in this branch has enabled pickup queues.
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={() => navigate('/locations')}>
              Open Locations
            </Button>
          </div>
        </div>
      ) : (
        <>
          <SummaryStrip items={board.summary} />
          <FilterBar
            search={{
              value: board.search.search,
              onChange: board.search.setSearch,
              label: 'Search queue cards',
              placeholder: 'Queue code, booking, receiver or telephone',
            }}
            active={board.search.searching}
            onReset={() => board.search.setSearch('')}
          />
          {board.error ? (
            <PageError
              title="Queue cards could not be loaded"
              error={board.error}
              onRetry={board.refresh}
            />
          ) : null}
          {board.queueCards.length === 0 && !board.error ? (
            <div className={notice}>No active queue cards right now.</div>
          ) : null}
          {board.queueCards.length > 0 && board.cards.length === 0 ? (
            <div className={notice}>No queue cards match this search.</div>
          ) : null}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {board.cards.map((card) => (
              <QueueBoardCard
                key={card.id}
                card={card}
                isNext={card.id === board.nextId}
                onSaved={board.refresh}
                onSecondReceiver={openSecondReceiver}
              />
            ))}
          </div>
        </>
      )}
      {secondReceiver.parcel ? <ParcelSecondReceiverDialog state={secondReceiver} /> : null}
    </PageShell>
  );
}
