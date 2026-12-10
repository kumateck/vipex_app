import { StyleSheet, View } from 'react-native';
import { Notice, SkeletonCard } from '@mobile/components/ui/v2';
import { mobileSpacing } from '@mobile/theme/layout';

export function RiderDashboardLoading() {
  return (
    <View style={styles.stack}>
      <SkeletonCard lines={4} />
      <SkeletonCard lines={3} />
      <SkeletonCard lines={3} />
    </View>
  );
}

export function RiderDashboardError(props: { message: string; onRetry: () => void }) {
  return (
    <Notice
      tone="danger"
      title="Analytics unavailable"
      message={props.message}
      actionLabel="Retry"
      onAction={props.onRetry}
    />
  );
}

const styles = StyleSheet.create({
  stack: { gap: mobileSpacing.md },
});
