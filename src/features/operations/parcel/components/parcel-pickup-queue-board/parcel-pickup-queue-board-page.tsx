import { ParcelHandoverNoteAction } from '@/features/operations/parcel-handover-note';
import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { formatDateTime as sharedFormatDateTime } from '@/lib/dates';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { useGetBranchOperationsSettingsQuery } from '@/features/branches/api/branches.api';
import { useAuthStore } from '@/stores/auth-store';
import { useLivePickupQueue } from '../../hooks/use-live-pickup-queue';
import { useListPickupQueueCardsQuery } from '../../api/parcel.api';
import ScrollableWrapper from '@/components/ui/scroll-wrapper';
import { ParcelStatus } from '@/db/schemas/enums';
import { ParcelSecondReceiverDialog } from '../../dialogs';
import { useParcelSecondReceiver } from '../../hooks';
import { QueueBoardCardActions } from './queue-board-card-actions';
import { CallSenderBadge } from '../call-sender-badge';
import { ViewParcelDetailsButton } from '@/features/operations/parcel-details';

function formatDateTime(value: string | null | undefined) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return sharedFormatDateTime(value);
}

function formatCurrency(amountPsw: number) {
  return `GHS ${(amountPsw / 100).toFixed(2)}`;
}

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
  const user = useAuthStore((state) => state.user);
  const branchId = user?.branch?.id ?? null;
  const { data: currentBranch } = useGetBranchOperationsSettingsQuery(branchId ?? '', {
    skip: !branchId,
  });
  const isPickupQueueEnabled = currentBranch?.usePickupQueue ?? false;
  const {
    data: queueCards = [],
    isLoading,
    refetch,
  } = useListPickupQueueCardsQuery(
    { branchId: branchId ?? '', paymentBucket },
    { skip: !branchId || !isPickupQueueEnabled },
  );

  const isLive = useLivePickupQueue(refetch, Boolean(branchId && isPickupQueueEnabled));
  const refresh = () => void refetch();
  const secondReceiver = useParcelSecondReceiver(refresh);
  const nextId = queueCards.find((card) => !card.holdComment)?.id;
  return (
    <ScrollableWrapper>
      <div className="w-full space-y-4 p-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <CardTitle>{title}</CardTitle>
              <CardDescription>
                {description}
                {isPickupQueueEnabled
                  ? isLive
                    ? ' · Live updates on'
                    : ' · Automatic refresh fallback'
                  : ''}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              onClick={() => void refetch()}
              disabled={isLoading || !isPickupQueueEnabled}
            >
              Refresh
            </Button>
          </CardHeader>
        </Card>

        {!isPickupQueueEnabled ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              No receiving location in this branch has enabled pickup queues.
              <div className="mt-3">
                <Button variant="outline" size="sm" onClick={() => navigate('/locations')}>
                  Open Locations
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {isPickupQueueEnabled && queueCards.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              No active queue cards right now.
            </CardContent>
          </Card>
        ) : null}

        {isPickupQueueEnabled ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {queueCards.map((card) => (
              <Card
                key={card.id}
                className={card.id === nextId ? 'border-primary shadow-sm' : undefined}
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-5xl font-black tracking-tight">
                        {card.queueCode}
                      </CardTitle>
                      <CardDescription className="mt-1 text-xs uppercase tracking-[0.2em]">
                        Queue #{card.queueNumber}
                      </CardDescription>
                      <div className="mt-3 flex items-center gap-1.5">
                        <p className="text-sm font-medium text-muted-foreground">
                          {card.receiverName ?? 'Unknown Receiver'}
                        </p>
                        <CallSenderBadge callSender={card.callSender} />
                      </div>
                    </div>
                    <Badge variant={card.id === nextId ? 'default' : 'secondary'}>
                      {card.holdComment
                        ? 'On hold'
                        : card.id === nextId
                          ? 'Next to Call'
                          : 'Waiting'}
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
                    onSaved={refresh}
                    onSecondReceiver={
                      secondReceiver.canManage
                        ? () =>
                            secondReceiver.open({
                              id: card.parcelId,
                              bookingCode: card.bookingCode,
                              status: card.parcelStatus ?? ParcelStatus.AWAITING_PICKUP,
                              receiverName: card.receiverName,
                              receiverPhone: card.receiverPhone,
                            })
                        : undefined
                    }
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : null}
      </div>
      {secondReceiver.parcel ? <ParcelSecondReceiverDialog state={secondReceiver} /> : null}
    </ScrollableWrapper>
  );
}
