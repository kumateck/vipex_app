import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileTextStyles } from '@mobile/theme/layout';
import type { ReactionSummary } from '../types/conversation.types';

/** Reaction chips under a bubble; tapping one adds or removes your reaction. */
export const MessageReactions = memo(function MessageReactions({
  reactions,
  alignEnd,
  onToggle,
}: {
  reactions: ReactionSummary[];
  alignEnd: boolean;
  onToggle: (emoji: string) => void;
}) {
  const { theme } = useAppearance();
  if (!reactions.length) return null;
  return (
    <View style={[styles.row, alignEnd ? styles.end : styles.start]}>
      {reactions.map((reaction) => (
        <Pressable
          key={reaction.emoji}
          onPress={() => onToggle(reaction.emoji)}
          accessibilityRole="button"
          accessibilityState={{ selected: reaction.mine }}
          accessibilityLabel={`${reaction.emoji} ${reaction.count}${reaction.mine ? ', including you' : ''}. ${
            reaction.mine ? 'Removes your reaction.' : 'Adds this reaction.'
          }`}
          hitSlop={6}
          style={[
            styles.chip,
            {
              backgroundColor: reaction.mine ? theme.colors.selected : theme.colors.card,
              borderColor: reaction.mine ? theme.colors.primary : theme.colors.border,
            },
          ]}
        >
          <Text style={styles.emoji}>{reaction.emoji}</Text>
          {reaction.count > 1 ? (
            <Text style={[styles.count, { color: theme.colors.textMuted }]}>{reaction.count}</Text>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: -6, paddingHorizontal: 8 },
  start: { alignSelf: 'flex-start' },
  end: { alignSelf: 'flex-end' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 7,
    minHeight: 26,
  },
  emoji: { fontSize: 14 },
  count: { ...mobileTextStyles.caption2, fontWeight: '600' },
});
