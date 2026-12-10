import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Avatar, IconButton, ListRow } from '@mobile/components/ui/v2';
import { directoryTime } from '@mobile/features/communication/workplace-directory/utils/directory-time';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { CallHistoryRow as Row } from '../hooks/use-call-history';
import type { CallType } from '../types/call.types';
import { callDurationLabel, callOutcomeLabel } from '../utils/call-history';

type Props = {
  row: Row;
  disabled: boolean;
  onOpen: (row: Row) => void;
  onCallBack: (row: Row, callType: CallType) => void;
};

/** Name, direction and outcome, voice or video, duration, time, and call back. */
export const CallHistoryRow = memo(function CallHistoryRow({
  row,
  disabled,
  onOpen,
  onCallBack,
}: Props) {
  const { theme } = useAppearance();
  const { call, incoming, outcome } = row;
  const video = call.callType === 'video';
  const missed = outcome === 'missed' || outcome === 'declined';
  const outcomeLabel = callOutcomeLabel(outcome, incoming);
  const duration = callDurationLabel(call.startedAt, call.endedAt);
  const subtitle = [outcomeLabel, video ? 'Video' : 'Voice', duration].filter(Boolean).join(' · ');
  const time = directoryTime(call.createdAt);
  const direction = incoming ? 'Incoming' : 'Outgoing';
  return (
    <ListRow
      title={row.name}
      subtitle={subtitle}
      meta={time}
      onPress={row.thread ? () => onOpen(row) : undefined}
      accessibilityLabel={[row.name, direction, subtitle, time].filter(Boolean).join(', ')}
      leading={
        <View>
          <Avatar name={row.name} size={48} shape={row.isGroup ? 'square' : 'circle'} />
          <View style={[styles.arrow, { backgroundColor: theme.colors.card }]}>
            <Ionicons
              name={incoming ? 'arrow-down' : 'arrow-up'}
              size={12}
              color={missed ? theme.colors.danger : theme.colors.success}
              style={styles.tilt}
            />
          </View>
        </View>
      }
      trailing={
        row.canCallBack ? (
          <IconButton
            icon={video ? 'videocam-outline' : 'call-outline'}
            label={`${video ? 'Video' : 'Voice'} call ${row.name}`}
            onPress={() => onCallBack(row, video ? 'video' : 'audio')}
            disabled={disabled}
          />
        ) : null
      }
    />
  );
});

const styles = StyleSheet.create({
  arrow: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // ↙ incoming, ↗ outgoing.
  tilt: { transform: [{ rotate: '45deg' }] },
});
