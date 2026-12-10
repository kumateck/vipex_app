import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { formatMessageTime } from '@mobile/features/communication/utils/thread-time';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileTextStyles } from '@mobile/theme/layout';

type Status = 'sending' | 'failed' | 'sent' | 'read' | null;

const STATUS_LABEL = { sending: 'Sending', failed: 'Not sent', sent: 'Sent', read: 'Read' };

/** "edited", the time and, on your own messages, the delivery ticks. */
export const MessageMeta = memo(function MessageMeta({
  createdAt,
  edited,
  starred,
  status,
  color,
}: {
  createdAt: string | null | undefined;
  edited: boolean;
  starred: boolean;
  status: Status;
  color: string;
}) {
  const { theme } = useAppearance();
  const tickColor = status === 'failed' ? theme.colors.danger : color;
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={[
        starred ? 'Starred' : null,
        edited ? 'Edited' : null,
        formatMessageTime(createdAt),
        status ? STATUS_LABEL[status] : null,
      ]
        .filter(Boolean)
        .join(', ')}
    >
      {starred ? <Ionicons name="star" size={11} color={color} /> : null}
      {edited ? <Text style={[styles.text, { color }]}>edited</Text> : null}
      <Text style={[styles.text, { color }]}>{formatMessageTime(createdAt)}</Text>
      {status === 'sending' ? <Ionicons name="time-outline" size={13} color={color} /> : null}
      {status === 'failed' ? <Ionicons name="alert-circle" size={13} color={tickColor} /> : null}
      {status === 'sent' ? <Ionicons name="checkmark" size={14} color={color} /> : null}
      {status === 'read' ? <Ionicons name="checkmark-done" size={14} color={color} /> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 2,
  },
  text: { ...mobileTextStyles.caption2 },
});
