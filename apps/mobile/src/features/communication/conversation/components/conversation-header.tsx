import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Avatar, IconButton } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';

type Props = {
  title: string;
  isGroup: boolean;
  participantCount: number;
  typingLabel: string | null;
  connected: boolean;
  onBack: () => void;
  call: { canCall: boolean; startVoice: () => void; startVideo: () => void };
};

/** Back, avatar, name, a status line (typing, members or reconnecting) and call buttons. */
export const ConversationHeader = memo(function ConversationHeader({
  title,
  isGroup,
  participantCount,
  typingLabel,
  connected,
  onBack,
  call,
}: Props) {
  const { theme } = useAppearance();
  const insets = useSafeAreaInsets();
  const status = typingLabel
    ? typingLabel
    : !connected
      ? 'Connecting…'
      : isGroup
        ? `${participantCount} ${participantCount === 1 ? 'member' : 'members'}`
        : null;
  return (
    <View
      style={[
        styles.bar,
        {
          paddingTop: insets.top + 4,
          backgroundColor: theme.colors.card,
          borderBottomColor: theme.colors.separator,
        },
      ]}
    >
      <IconButton icon="chevron-back" label="Back" onPress={onBack} />
      <Avatar name={title} size={38} shape={isGroup ? 'square' : 'circle'} />
      <View style={styles.text} accessible accessibilityRole="header">
        <AppText variant="headline" numberOfLines={1}>
          {title}
        </AppText>
        {status ? (
          <AppText
            variant="caption1"
            tone={typingLabel ? 'primary' : !connected ? 'warning' : 'subtle'}
            numberOfLines={1}
          >
            {status}
          </AppText>
        ) : null}
      </View>
      <IconButton
        icon="videocam-outline"
        label="Video call"
        onPress={call.startVideo}
        disabled={!call.canCall}
      />
      <IconButton
        icon="call-outline"
        label="Voice call"
        onPress={call.startVoice}
        disabled={!call.canCall}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 6,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1, minWidth: 0, paddingRight: 4 },
});
