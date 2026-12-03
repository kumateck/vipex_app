import { Text } from 'react-native';
import { AppSelectField } from '@mobile/components/ui';
import { useAppearance } from '@mobile/providers/appearance-provider';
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
  const { theme } = useAppearance();
  const showBoards = access.canReadReceiverBoard || access.canReadSenderBoard;
  return (
    <>
      {boards.locationOptions?.length ? (
        <AppSelectField
          label="Pickup location"
          value={boards.locationValue}
          options={[
            { value: 'all', label: 'All pickup locations' },
            ...boards.locationOptions.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          onValueChange={(id) => {
            onLocationChange();
            boards.selectLocation(id);
          }}
        />
      ) : null}
      {showBoards ? (
        <Text style={{ color: theme.colors.textMuted }}>
          {boards.connected
            ? 'Live updates on'
            : 'Reconnecting. The boards refresh every 15 seconds.'}
        </Text>
      ) : null}
      {boards.locationError ? (
        <Text accessibilityRole="alert" style={{ color: theme.colors.danger }}>
          {boards.locationError}
        </Text>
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
