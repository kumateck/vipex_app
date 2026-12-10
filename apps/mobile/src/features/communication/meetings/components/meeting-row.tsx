import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText, StatusBadge } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { Meeting } from '../types/meeting.types';
import {
  meetingStatusLabel,
  meetingStatusTone,
  meetingWhenWithRepeat,
} from '../utils/meeting-format';

type Props = { meeting: Meeting; onOpen: (meeting: Meeting) => void };

/** Title and status, the time with the repeat rule, and the host. */
export const MeetingRow = memo(function MeetingRow({ meeting, onOpen }: Props) {
  const { theme } = useAppearance();
  const when = meetingWhenWithRepeat(meeting);
  const host = meeting.isHost ? 'You are hosting' : `Hosted by ${meeting.hostName}`;
  const status = meetingStatusLabel(meeting.status);
  return (
    <Pressable
      onPress={() => onOpen(meeting)}
      accessibilityRole="button"
      accessibilityLabel={`${meeting.title}. ${status}. ${when}. ${host}.`}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: theme.colors.border },
        pressed ? { backgroundColor: theme.colors.cardMuted } : null,
      ]}
    >
      <View style={[styles.icon, { backgroundColor: theme.colors.cardMuted }]}>
        <Ionicons
          name={meeting.callType === 'audio' ? 'call-outline' : 'videocam-outline'}
          size={20}
          color={theme.colors.text}
        />
      </View>
      <View style={styles.body}>
        <View style={styles.top}>
          <AppText variant="headline" numberOfLines={1} style={styles.title}>
            {meeting.title}
          </AppText>
          <StatusBadge label={status} tone={meetingStatusTone(meeting.status)} />
        </View>
        <AppText variant="subhead" tone="subtle" numberOfLines={2}>
          {when}
        </AppText>
        <AppText variant="footnote" tone="subtle" numberOfLines={1}>
          {host}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.colors.textSubtle} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flexShrink: 1 },
});
