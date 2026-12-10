import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { ConversationMessage } from '../types/conversation.types';

/** The latest pinned message above the conversation; tapping it jumps to the message. */
export const PinnedBar = memo(function PinnedBar({
  message,
  onPress,
}: {
  message: ConversationMessage;
  onPress: (messageId: string) => void;
}) {
  const { theme } = useAppearance();
  const text = (message.body ?? '').trim() || 'Attachment';
  return (
    <Pressable
      onPress={() => onPress(message.id)}
      accessibilityRole="button"
      accessibilityLabel={`Pinned message: ${text}. Shows it in the conversation.`}
      style={[
        styles.bar,
        { backgroundColor: theme.colors.card, borderBottomColor: theme.colors.separator },
      ]}
    >
      <View style={[styles.mark, { backgroundColor: theme.colors.primary }]} />
      <Ionicons name="pin" size={16} color={theme.colors.primary} />
      <View style={styles.text}>
        <AppText variant="caption1" tone="primary" weight="600">
          Pinned
        </AppText>
        <AppText variant="footnote" numberOfLines={1}>
          {text}
        </AppText>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  mark: { width: 3, alignSelf: 'stretch', marginVertical: 8, borderRadius: 2 },
  text: { flex: 1, minWidth: 0 },
});
