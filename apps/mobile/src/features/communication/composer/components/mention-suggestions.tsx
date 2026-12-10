import { memo } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { AppText, Avatar } from '@mobile/components/ui/v2';
import { normalizeMentionHandle } from '@mobile/features/communication/utils/thread-mentions';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { MobileUserOption } from '@mobile/types/communication';

/** People to mention while typing "@" in a group; @everyone first. */
export const MentionSuggestions = memo(function MentionSuggestions({
  users,
  onPick,
}: {
  users: MobileUserOption[];
  onPick: (user: MobileUserOption | 'everyone') => void;
}) {
  const { theme } = useAppearance();
  const rowStyle = ({ pressed }: { pressed: boolean }) => [
    styles.row,
    pressed && { backgroundColor: theme.colors.pressed },
  ];
  return (
    <ScrollView
      style={[styles.list, { backgroundColor: theme.colors.card }]}
      keyboardShouldPersistTaps="always"
      accessibilityLabel="Mention suggestions"
    >
      <Pressable onPress={() => onPick('everyone')} accessibilityRole="button" style={rowStyle}>
        <Avatar name="Everyone" size={32} shape="square" />
        <AppText variant="callout" weight="600">
          @everyone
        </AppText>
      </Pressable>
      {users.map((user) => (
        <Pressable
          key={user.id}
          onPress={() => onPick(user)}
          accessibilityRole="button"
          accessibilityLabel={`Mention ${user.fullname}`}
          style={rowStyle}
        >
          <Avatar name={user.fullname} size={32} />
          <AppText variant="callout" weight="600" numberOfLines={1} style={styles.name}>
            {user.fullname}
          </AppText>
          <AppText variant="caption1" tone="subtle" numberOfLines={1}>
            @{normalizeMentionHandle(user.email.split('@')[0] ?? user.fullname)}
          </AppText>
        </Pressable>
      ))}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  list: { maxHeight: 220, borderRadius: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  name: { flexShrink: 1 },
});
