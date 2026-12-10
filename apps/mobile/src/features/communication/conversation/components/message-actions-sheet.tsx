import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText, BottomSheet, type IconName } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { ConversationMessage } from '../types/conversation.types';
import type { availableActions } from '../utils/message-state';

export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const;

export type SheetAction =
  | 'reply'
  | 'forward'
  | 'select'
  | 'copy'
  | 'pin'
  | 'star'
  | 'edit'
  | 'delete'
  | 'report';

type Props = {
  message: ConversationMessage | null;
  actions: ReturnType<typeof availableActions> | null;
  pinned: boolean;
  starred: boolean;
  myReaction: string | null;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onAction: (action: SheetAction) => void;
};

/** The long-press menu: quick reactions, then the actions this message allows. */
export const MessageActionsSheet = memo(function MessageActionsSheet(props: Props) {
  const { theme } = useAppearance();
  const allowed = props.actions;
  const rows: { action: SheetAction; label: string; icon: IconName; danger?: boolean }[] = [];
  if (allowed?.reply) rows.push({ action: 'reply', label: 'Reply', icon: 'arrow-undo-outline' });
  if (allowed?.forward)
    rows.push({ action: 'forward', label: 'Forward', icon: 'arrow-redo-outline' });
  if (allowed?.select)
    rows.push({ action: 'select', label: 'Select messages', icon: 'checkmark-circle-outline' });
  if (allowed?.copy) rows.push({ action: 'copy', label: 'Copy text', icon: 'copy-outline' });
  if (allowed?.pin)
    rows.push({ action: 'pin', label: props.pinned ? 'Unpin' : 'Pin', icon: 'pin-outline' });
  if (allowed?.star)
    rows.push({ action: 'star', label: props.starred ? 'Unstar' : 'Star', icon: 'star-outline' });
  if (allowed?.edit) rows.push({ action: 'edit', label: 'Edit', icon: 'create-outline' });
  if (allowed?.delete)
    rows.push({ action: 'delete', label: 'Delete', icon: 'trash-outline', danger: true });
  if (allowed?.report)
    rows.push({ action: 'report', label: 'Report', icon: 'flag-outline', danger: true });

  return (
    <BottomSheet visible={Boolean(props.message)} onClose={props.onClose}>
      {allowed?.react ? (
        <View style={styles.reactions} accessibilityRole="toolbar" accessibilityLabel="React">
          {QUICK_REACTIONS.map((emoji) => {
            const mine = props.myReaction === emoji;
            return (
              <Pressable
                key={emoji}
                onPress={() => props.onReact(emoji)}
                accessibilityRole="button"
                accessibilityState={{ selected: mine }}
                accessibilityLabel={mine ? `Remove ${emoji}` : `React ${emoji}`}
                style={[
                  styles.emojiButton,
                  { backgroundColor: mine ? theme.colors.selected : theme.colors.cardMuted },
                ]}
              >
                <Text style={styles.emoji}>{emoji}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {rows.map((row) => (
        <Pressable
          key={row.action}
          onPress={() => props.onAction(row.action)}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.row,
            pressed && { backgroundColor: theme.colors.pressed },
          ]}
        >
          <Ionicons
            name={row.icon}
            size={22}
            color={row.danger ? theme.colors.danger : theme.colors.textMuted}
          />
          <AppText variant="body" tone={row.danger ? 'danger' : 'default'}>
            {row.label}
          </AppText>
        </Pressable>
      ))}
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  reactions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  emojiButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
    minHeight: 52,
  },
});
