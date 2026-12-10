import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileTextStyles } from '@mobile/theme/layout';
import type { CommunicationMessage } from '@mobile/types/communication';
import { useCallCard } from '../hooks/use-call-card';

type Props = { message: CommunicationMessage; mine: boolean; textColor: string };

/** A call in the chat: voice or video, how it went, and Join while a group call goes on. */
export const CallCard = memo(function CallCard({ message, mine, textColor }: Props) {
  const { theme } = useAppearance();
  const card = useCallCard(message, mine);
  const icon = card.missed ? 'call' : card.isVideo ? 'videocam' : 'call';
  const iconColor = card.missed && !mine ? theme.colors.danger : textColor;
  return (
    <View style={styles.row}>
      <View
        style={[
          styles.badge,
          { backgroundColor: mine ? 'rgba(255,255,255,0.18)' : theme.colors.cardMuted },
        ]}
      >
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
          {card.title}
        </Text>
        <Text style={[styles.subtitle, { color: textColor }]} numberOfLines={2}>
          {card.subtitle}
        </Text>
      </View>
      {card.onJoin ? (
        <Pressable
          onPress={card.onJoin}
          accessibilityRole="button"
          accessibilityLabel={`Join ${card.isVideo ? 'video' : 'voice'} call`}
          hitSlop={6}
          style={({ pressed }) => [
            styles.join,
            { backgroundColor: mine ? theme.colors.card : theme.colors.primary },
            pressed ? styles.pressed : null,
          ]}
        >
          <Text
            style={[
              styles.joinText,
              { color: mine ? theme.colors.text : theme.colors.primaryText },
            ]}
          >
            Join
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 200, paddingVertical: 2 },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flexShrink: 1, flexGrow: 1 },
  title: { ...mobileTextStyles.subhead, fontWeight: '600' },
  subtitle: { ...mobileTextStyles.caption1, opacity: 0.8 },
  join: { paddingHorizontal: 14, minHeight: 34, borderRadius: 17, justifyContent: 'center' },
  joinText: { ...mobileTextStyles.subhead, fontWeight: '600' },
  pressed: { opacity: 0.75 },
});
