import { memo, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Avatar, CountBadge, ListRow } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { CommunicationThread } from '@mobile/types/communication';
import type { DirectoryConversation } from '../types/directory';

type ConversationRowProps = {
  row: DirectoryConversation;
  onOpen: (thread: CommunicationThread) => void;
};

/** Dodo chat row: avatar, name, last message, time and unread badge (with @ for mentions). */
export const ConversationRow = memo(function ConversationRow({
  row,
  onOpen,
}: ConversationRowProps) {
  const { theme } = useAppearance();
  const open = useCallback(() => onOpen(row.thread), [onOpen, row.thread]);
  const unread = row.unread > 0;
  const label = [
    row.kind === 'group' ? `Group ${row.title}` : row.title,
    row.preview,
    row.time,
    unread ? `${row.unread} unread` : null,
    row.mentions ? 'you were mentioned' : null,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <ListRow
      title={row.title}
      subtitle={row.preview || row.subtitle}
      meta={row.time}
      emphasised={unread}
      onPress={open}
      accessibilityLabel={label}
      leading={
        <Avatar name={row.title} shape={row.kind === 'group' ? 'square' : 'circle'} size={48} />
      }
      trailing={
        unread ? (
          <View style={styles.badges}>
            {row.mentions ? (
              <View style={[styles.mention, { backgroundColor: theme.chat.unreadBadge }]}>
                <AppText
                  variant="caption2"
                  weight="700"
                  style={{ color: theme.chat.unreadBadgeText }}
                >
                  @
                </AppText>
              </View>
            ) : null}
            <CountBadge count={row.unread} />
          </View>
        ) : null
      }
    />
  );
});

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  mention: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
