import { memo } from 'react';
import { ParcelHandoverNoteAction } from '@/features/operations/parcel-handover-note';
import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { ViewParcelDetailsButton } from '@/features/operations/parcel-details';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime as sharedFormatDateTime } from '@/lib/dates';
import type { PickupQueueCard } from '../../api/parcel.api';
import { CallSenderBadge } from '../call-sender-badge';
import { QueueBoardCardActions } from './queue-board-card-actions';

function formatDateTime(value: string | null | undefined) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return sharedFormatDateTime(value);
}

function formatCurrency(amountPsw: number) {
  return `GHS ${(amountPsw / 100).toFixed(2)}`;
}

/** One queue card: code, receiver, booking, amounts and the call / hold actions. */
export const QueueBoardCard = memo(function QueueBoardCard({
  card,
  isNext,
  onSaved,
  onSecondReceiver,
}: {
  card: PickupQueueCard;
  isNext: boolean;
  onSaved: () => void;
  onSecondReceiver?: (card: PickupQueueCard) => void;
}) {
  return (
    <Card className={isNext ? 'border-primary shadow-sm' : undefined}>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-5xl font-black tracking-tight">{card.queueCode}</CardTitle>
            <CardDescription className="mt-1 text-xs tracking-[0.2em] uppercase">
              Queue #{card.queueNumber}
            </CardDescription>
            <div className="mt-3 flex items-center gap-1.5">
              <p className="text-muted-foreground text-sm font-medium">
                {card.receiverName ?? 'Unknown Receiver'}
              </p>
              <CallSenderBadge callSender={card.callSender} />
            </div>
          </div>
          <Badge variant={isNext ? 'default' : 'secondary'}>
            {card.holdComment ? 'On hold' : isNext ? 'Next to Call' : 'Waiting'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>
          <strong>Telephone:</strong> {card.receiverPhone ?? '-'}
        </p>
        <p className="flex flex-wrap items-center gap-2">
          <strong>Booking:</strong> {card.bookingCode}
          <ParcelHandoverNoteAction
            parcelId={card.parcelId}
            hasHandoverNote={card.hasHandoverNote}
            handoverNoteCritical={card.handoverNoteCritical}
          />
          <ViewParcelDetailsButton parcelId={card.parcelId} />
        </p>
        <ParcelPickupOffice parcel={card} />
        <p>
          <strong>Parcel:</strong> {card.parcelDetails}
        </p>
        <p>
          <strong>Total Charge:</strong> {formatCurrency(card.chargePsw)}
        </p>
        <p>
          <strong>Receiver Due:</strong> {formatCurrency(card.plannedToBePaidPsw)}
        </p>
        <p>
          <strong>Queued At:</strong> {formatDateTime(card.queuedAt)}
        </p>
        <QueueBoardCardActions
          card={card}
          onSaved={onSaved}
          onSecondReceiver={onSecondReceiver ? () => onSecondReceiver(card) : undefined}
        />
      </CardContent>
    </Card>
  );
});
