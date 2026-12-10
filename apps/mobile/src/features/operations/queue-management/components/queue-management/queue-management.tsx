import { useQueueManagement } from '../../hooks';
import { Button, EmptyState, Screen } from '@mobile/components/ui/v2';
import { QueueTicketDialog } from '../../dialogs';
import { QueueBoardSection } from './queue-board-section';
import { QueueParcelActions } from '../queue-parcel-actions';
import { QueueDetailsCard } from './queue-details-card';
import { QueueHeader } from './queue-header';
import { QueueBoardControls } from './queue-board-controls';
import { QueueParcelSearch } from './queue-parcel-search';

export function QueueManagement() {
  const queue = useQueueManagement();
  const { boards, access } = queue;
  const selectedParcel = queue.selectedParcel;
  const issuedTicket = selectedParcel ? queue.issuance.getTicket(selectedParcel.id) : undefined;

  if (!access.canView) {
    return (
      <Screen scrollable={false}>
        <QueueHeader branchName={queue.branchName} />
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to access queue operations."
        />
      </Screen>
    );
  }

  const loadingBoards = boards.receiver.loading || boards.sender.loading;
  const onRefresh = () => void boards.refresh();
  return (
    <Screen
      refreshing={loadingBoards && !boards.connected}
      onRefresh={onRefresh}
      keyboardShouldPersistTaps="handled"
    >
      <QueueHeader branchName={queue.branchName} />
      <QueueBoardControls boards={boards} access={access} onLocationChange={queue.closeDetails} />
      <QueueParcelSearch queue={queue} onRefresh={onRefresh} loadingBoards={loadingBoards} />
      {queue.selectedParcel && access.canReadParcels ? (
        <QueueDetailsCard
          parcel={queue.selectedParcel}
          details={queue.selectedDetails ?? null}
          detailsLoading={queue.detailsLoading}
          detailsError={queue.detailsError}
          alreadyQueued={queue.alreadyQueued || Boolean(issuedTicket)}
          issuedCode={issuedTicket?.queueCode}
          onRetry={() => {
            if (queue.selectedParcel) void queue.selectParcel(queue.selectedParcel);
          }}
          canIssueQueue={queue.canIssueSelectedQueue && !issuedTicket}
          canIssueTicket={access.canIssueTicket}
          issuing={queue.issuance.isIssuing(queue.selectedParcel.id)}
          onIssue={() => void queue.issueSelectedTicket()}
          onClose={queue.closeDetails}
        >
          {issuedTicket ? (
            <Button
              title={`View ticket ${issuedTicket.queueCode}`}
              variant="secondary"
              onPress={() => queue.issuance.showTicket(queue.selectedParcel!.id)}
            />
          ) : null}
          <QueueParcelActions
            key={queue.selectedParcel.id}
            parcelId={queue.selectedParcel.id}
            receiverOnly
            onSaved={() => {
              if (queue.selectedParcel) void queue.selectParcel(queue.selectedParcel);
            }}
          />
        </QueueDetailsCard>
      ) : null}
      {access.canReadReceiverBoard ? (
        <QueueBoardSection
          title="Receiver queue"
          subtitle="To-pay parcels ready for pickup"
          emptyMessage="No active receiver queue tickets here."
          {...boards.receiver}
          onSaved={onRefresh}
          onCopy={queue.copyQueueCode}
          onShare={(card) => void queue.shareQueueCard(card)}
        />
      ) : null}
      {access.canReadSenderBoard ? (
        <QueueBoardSection
          title="Waiting pickup"
          subtitle="Sender-paid parcels awaiting collection"
          emptyMessage="No sender-paid parcels are waiting for pickup here."
          {...boards.sender}
          onSaved={onRefresh}
          onCopy={queue.copyQueueCode}
          onShare={(card) => void queue.shareQueueCard(card)}
        />
      ) : null}
      {queue.issuance.ticket ? (
        <QueueTicketDialog ticket={queue.issuance.ticket} onClose={queue.issuance.closeTicket} />
      ) : null}
    </Screen>
  );
}
