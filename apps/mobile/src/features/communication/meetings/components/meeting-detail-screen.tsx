import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  Button,
  EmptyState,
  ScreenHeader,
  SkeletonRows,
  StatusBadge,
} from '@mobile/components/ui/v2';
import { router } from '@mobile/navigation/router-compat';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useMeetingDetail } from '../hooks/use-meeting-detail';
import {
  isMeetingOpen,
  meetingRepeatText,
  meetingStatusLabel,
  meetingStatusTone,
  meetingWhen,
} from '../utils/meeting-format';
import { MeetingInviteeList } from './meeting-invitee-list';

function confirm(title: string, message: string, action: string, run: () => void) {
  Alert.alert(title, message, [
    { text: 'Keep it', style: 'cancel' },
    { text: action, style: 'destructive', onPress: run },
  ]);
}

/** One meeting: when, repeat rule, host, description, invitees, Join and the host's controls. */
export function MeetingDetailScreen() {
  const { theme } = useAppearance();
  const detail = useMeetingDetail();
  const { meeting } = detail;
  const back = () => router.back();

  if (!meeting) {
    return (
      <View style={[styles.root, { backgroundColor: theme.colors.bg }]}>
        <ScreenHeader title="Meeting" onBack={back} safeTop />
        {detail.loading ? (
          <SkeletonRows />
        ) : (
          <EmptyState
            icon="cloud-offline-outline"
            title="This meeting did not load"
            message={detail.error ?? undefined}
            actionLabel="Try again"
            onAction={() => void detail.reload()}
          />
        )}
      </View>
    );
  }

  const open = isMeetingOpen(meeting.status);
  const repeats = meetingRepeatText(meeting);
  const canCancel = meeting.isHost && meeting.status === 'scheduled';
  const canEnd = meeting.isHost && meeting.status === 'live';
  return (
    <View style={[styles.root, { backgroundColor: theme.colors.bg }]}>
      <ScreenHeader title="Meeting" onBack={back} safeTop />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.section}>
          <View style={styles.badge}>
            <StatusBadge
              label={meetingStatusLabel(meeting.status)}
              tone={meetingStatusTone(meeting.status)}
            />
          </View>
          <AppText variant="title2" accessibilityRole="header">
            {meeting.title}
          </AppText>
          <AppText variant="body">
            {repeats ? `Next: ${meetingWhen(meeting)}` : meetingWhen(meeting)}
          </AppText>
          {repeats ? (
            <AppText variant="subhead" tone="subtle">
              {repeats}
              {meeting.recurrenceUntil
                ? ` until ${new Date(meeting.recurrenceUntil).toLocaleDateString([], {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}`
                : ''}
            </AppText>
          ) : null}
          <AppText variant="subhead" tone="subtle">
            {meeting.callType === 'audio' ? 'Voice meeting' : 'Video meeting'} · Code{' '}
            {meeting.joinCode}
          </AppText>
        </View>
        {meeting.description ? <AppText variant="body">{meeting.description}</AppText> : null}
        {open ? (
          <Button title="Join meeting" icon="enter-outline" onPress={detail.join} fullWidth />
        ) : null}
        {canCancel || canEnd ? (
          <Button
            title={canCancel ? 'Cancel meeting' : 'End meeting'}
            variant="destructive"
            loading={detail.closing}
            fullWidth
            onPress={() =>
              canCancel
                ? confirm(
                    'Cancel this meeting?',
                    repeats
                      ? 'This cancels every meeting in the series for everyone.'
                      : 'Everyone invited sees it as cancelled.',
                    'Cancel meeting',
                    () => void detail.close('cancel'),
                  )
                : confirm(
                    'End this meeting?',
                    'Everyone in the room is removed.',
                    'End meeting',
                    () => void detail.close('end'),
                  )
            }
          />
        ) : null}
        <View style={styles.section}>
          <AppText variant="headline" accessibilityRole="header">
            People ({meeting.invitees.length + 1})
          </AppText>
          <MeetingInviteeList hostName={meeting.hostName} invitees={meeting.invitees} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: 16, gap: 20 },
  section: { gap: 6 },
  badge: { flexDirection: 'row' },
});
