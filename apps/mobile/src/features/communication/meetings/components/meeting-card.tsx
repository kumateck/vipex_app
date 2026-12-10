import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { router } from '@mobile/navigation/router-compat';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileTextStyles } from '@mobile/theme/layout';
import type { CommunicationMessage } from '@mobile/types/communication';
import { meetingCardFrom } from '../utils/meeting-card';

type Props = { message: CommunicationMessage; mine: boolean; textColor: string };

/** A meeting invitation in a chat: title, time and repeat rule, and Open. */
export const MeetingCard = memo(function MeetingCard({ message, mine, textColor }: Props) {
  const { theme } = useAppearance();
  const card = meetingCardFrom(message.metadataJson);
  if (!card) {
    return <Text style={[mobileTextStyles.body, { color: textColor }]}>Meeting invitation</Text>;
  }
  const open = () =>
    router.push({
      pathname: '/communication/meeting/[meetingId]',
      params: { meetingId: card.meetingId },
    } as never);
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View
          style={[
            styles.badge,
            { backgroundColor: mine ? 'rgba(255,255,255,0.18)' : theme.colors.cardMuted },
          ]}
        >
          <Ionicons name={card.isVideo ? 'videocam' : 'call'} size={18} color={textColor} />
        </View>
        <View style={styles.text}>
          <Text style={[styles.eyebrow, { color: textColor }]}>Meeting invitation</Text>
          <Text style={[styles.title, { color: textColor }]} numberOfLines={2}>
            {card.title}
          </Text>
          <Text style={[styles.when, { color: textColor }]}>{card.when}</Text>
        </View>
      </View>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`Open meeting ${card.title}`}
        style={({ pressed }) => [
          styles.open,
          { backgroundColor: mine ? theme.colors.card : theme.colors.primary },
          pressed ? styles.pressed : null,
        ]}
      >
        <Text
          style={[styles.openText, { color: mine ? theme.colors.text : theme.colors.primaryText }]}
        >
          Open
        </Text>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { gap: 10, minWidth: 220, paddingVertical: 2 },
  row: { flexDirection: 'row', gap: 10 },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flexShrink: 1, flexGrow: 1, gap: 2 },
  eyebrow: { ...mobileTextStyles.caption1, opacity: 0.8 },
  title: { ...mobileTextStyles.headline },
  when: { ...mobileTextStyles.footnote, opacity: 0.9 },
  open: { alignSelf: 'flex-start', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 7 },
  openText: { ...mobileTextStyles.subhead, fontWeight: '600' },
  pressed: { opacity: 0.75 },
});
