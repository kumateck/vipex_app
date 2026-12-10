import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  AppText,
  Button,
  Card,
  DateField,
  EmptyState,
  formatDateKey,
  Screen,
  StatTile,
} from '@mobile/components/ui/v2';
import { PaymentBreakdownCard } from '@mobile/components/courier';
import {
  formatCedisFromPsw,
  shiftDateKey,
  todayDateKey,
} from '@mobile/features/rider/hooks/use-rider-board-data';
import { mobileSpacing } from '@mobile/theme/layout';
import { useRiderDashboard } from '@mobile/features/dashboard/hooks/use-rider-dashboard';
import { RiderBoardLoadError } from '@mobile/features/rider/components/rider-board-load-error';

/** Rider operations: one day's delivery totals and what was collected. */
export function RiderSummaryScreen() {
  const [selectedDate, setSelectedDate] = useState(todayDateKey);
  const today = todayDateKey();
  const {
    canView,
    refreshing,
    refresh,
    error,
    data: dailyAnalytics,
  } = useRiderDashboard(selectedDate);

  if (!canView) {
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to access rider operations."
        />
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {error ? <RiderBoardLoadError message={error} onRetry={refresh} /> : null}
      <AppText variant="subhead" weight="600" tone="subtle">
        Summary for {formatDateKey(selectedDate)}
      </AppText>

      <Card>
        <DateField label="Date" value={selectedDate} onChange={setSelectedDate} />
        <View style={styles.row}>
          <Button
            title="Previous"
            icon="chevron-back"
            variant="secondary"
            onPress={() => setSelectedDate((prev) => shiftDateKey(prev, -1))}
          />
          <Button title="Today" variant="secondary" onPress={() => setSelectedDate(today)} />
          <Button
            title="Next"
            variant="secondary"
            onPress={() => setSelectedDate((prev) => shiftDateKey(prev, 1))}
          />
        </View>
      </Card>

      <View style={styles.grid}>
        <View style={styles.row}>
          <StatTile label="Total Assigned" value={dailyAnalytics.assignedCount} />
          <StatTile label="Total Completed" value={dailyAnalytics.completedCount} />
        </View>
        <View style={styles.row}>
          <StatTile label="Total Returned" value={dailyAnalytics.returnedCount} />
          <StatTile
            label="Total Amount"
            value={formatCedisFromPsw(dailyAnalytics.totalAmountReceivedPsw)}
            tone="primary"
          />
        </View>
      </View>

      <PaymentBreakdownCard
        deliveryFeePsw={dailyAnalytics.deliveryFeeReceivedPsw}
        transitFeePsw={dailyAnalytics.toBePaidReceivedPsw}
        senderPaidTransit={false}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: mobileSpacing.sm },
  grid: { gap: mobileSpacing.sm },
});
