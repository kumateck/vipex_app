import { StyleSheet, View } from 'react-native';
import { AppText } from '@mobile/components/ui/v2';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileShadow, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

function QueueMetric({ icon, label, value }: { icon: string; label: string; value?: number }) {
  const { theme } = useAppearance();
  return (
    <View style={[styles.metric, mobileShadow.card, { backgroundColor: theme.colors.card }]}>
      <View style={[styles.icon, { backgroundColor: `${theme.colors.secondary}18` }]}>
        <Ionicons name={icon} size={18} color={theme.colors.secondary} />
      </View>
      <AppText variant="title1" style={styles.value}>
        {value ?? '—'}
      </AppText>
      <AppText variant="caption1" tone="muted" style={styles.label} numberOfLines={2}>
        {label}
      </AppText>
    </View>
  );
}

export function QueueOverview({
  receiverCount,
  waitingCount,
  showReceiver,
  showSender,
}: {
  receiverCount?: number;
  waitingCount?: number;
  showReceiver: boolean;
  showSender: boolean;
}) {
  return (
    <View style={styles.row}>
      {showReceiver ? (
        <QueueMetric icon="people-outline" label="Receiver queue" value={receiverCount} />
      ) : null}
      {showSender ? (
        <QueueMetric icon="cube-outline" label="Waiting pickup" value={waitingCount} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: mobileSpacing.sm },
  metric: { flex: 1, borderRadius: mobileRadius.lg, padding: mobileSpacing.md, gap: 6 },
  icon: {
    width: 34,
    height: 34,
    borderRadius: mobileRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { ...mobileTextStyles.title1, fontWeight: '800' },
  label: { ...mobileTextStyles.caption1, fontWeight: '600' },
});
