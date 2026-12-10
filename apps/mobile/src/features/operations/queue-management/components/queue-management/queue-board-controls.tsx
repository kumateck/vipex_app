import { AppText, SelectField } from '@mobile/components/ui/v2';
import type { useQueueManagement } from '../../hooks';
import { QueueOverview } from './queue-overview';

type Queue = ReturnType<typeof useQueueManagement>;

export function QueueBoardControls({
  boards,
  access,
  onLocationChange,
}: {
  boards: Queue['boards'];
  access: Queue['access'];
  onLocationChange: () => void;
}) {
  const showBoards = access.canReadReceiverBoard || access.canReadSenderBoard;
  return (
    <>
      {boards.locationOptions?.length ? (
        <SelectField
          label="Pickup location"
          value={boards.locationValue}
          options={[
            { value: 'all', label: 'All pickup locations' },
            ...boards.locationOptions.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          onChange={(id) => {
            onLocationChange();
            boards.selectLocation(id);
          }}
        />
      ) : null}
      {showBoards ? (
        <AppText variant="subhead" tone="muted">
          {boards.connected
            ? 'Live updates on'
            : 'Reconnecting. The boards refresh every 15 seconds.'}
        </AppText>
      ) : null}
      {boards.locationError ? (
        <AppText accessibilityRole="alert" variant="subhead" tone="danger">
          {boards.locationError}
        </AppText>
      ) : null}
      {showBoards ? (
        <QueueOverview
          showReceiver={access.canReadReceiverBoard}
          showSender={access.canReadSenderBoard}
          receiverCount={
            access.canReadReceiverBoard && boards.receiver.loaded
              ? boards.receiver.cards.filter((ticket) => !ticket.holdComment).length
              : undefined
          }
          waitingCount={
            access.canReadSenderBoard && boards.sender.loaded
              ? boards.sender.cards.filter((ticket) => !ticket.holdComment).length
              : undefined
          }
        />
      ) : null}
    </>
  );
}
