import { StyleSheet, View } from 'react-native';
import { AppText, Card, Notice, SkeletonCard } from '@mobile/components/ui/v2';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

export function CashierDashboardLoading() {
  return (
    <View style={styles.stack}>
      <SkeletonCard lines={4} />
      <SkeletonCard lines={3} />
    </View>
  );
}

export function CashierDashboardError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Notice
      tone="danger"
      title="Couldn't refresh dashboard"
      message={message}
      actionLabel="Retry"
      onAction={onRetry}
    />
  );
}

export function CashierDashboardAccessNotice() {
  const { theme } = useAppearance();

  return (
    <Card>
      <View style={styles.notice}>
        <Ionicons name="lock-closed-outline" size={25} color={theme.colors.warning} />
        <View style={styles.noticeCopy}>
          <AppText variant="headline" style={styles.noticeTitle}>
            Limited dashboard access
          </AppText>
          <AppText variant="footnote" tone="muted" style={styles.noticeBody}>
            Your role does not currently include access to cashier sessions. Ask an administrator to
            update the cashier role permissions.
          </AppText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  stack: { gap: mobileSpacing.md },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: mobileSpacing.md },
  noticeCopy: { flex: 1, minWidth: 0, gap: 3 },
  noticeTitle: { ...mobileTextStyles.headline },
  noticeBody: { ...mobileTextStyles.footnote },
});
