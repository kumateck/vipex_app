import { ParcelInstructions } from '@mobile/components/courier';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Screen,
  SkeletonCard,
  StatusBadge,
  TextField,
} from '@mobile/components/ui/v2';
import { router, useLocalSearchParams } from '@mobile/navigation/router-compat';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ParcelCard, PaymentBreakdownCard } from '@mobile/components/courier';
import { useAppearance } from '@mobile/providers/appearance-provider';
import {
  doorstepToParcelRow,
  formatCedisFromPsw,
  isCompletedStatus,
  toDateKey,
  useRiderBoardData,
} from '@mobile/features/rider/hooks/use-rider-board-data';
import { RiderBoardLoadError } from '@mobile/features/rider/components/rider-board-load-error';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import {
  getRiderCollectedDeliveryFeePsw,
  getRiderCollectedPrincipalPsw,
} from '@mobile/features/rider/assigned-deliveries/utils';

function DetailRow({ label, value, first }: { label: string; value: string; first?: boolean }) {
  const { theme } = useAppearance();
  return (
    <View
      style={[
        styles.detailRow,
        !first && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.colors.separator,
        },
      ]}
    >
      <AppText variant="subhead" tone="subtle" style={styles.detailLabel}>
        {label}
      </AppText>
      <AppText variant="subhead" style={styles.detailValue}>
        {value}
      </AppText>
    </View>
  );
}

export function RiderHistoryScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const initialDate = typeof params.date === 'string' && params.date.trim() ? params.date : '';
  const [search, setSearch] = useState('');
  const [selectedParcelId, setSelectedParcelId] = useState<string | null>(null);
  const {
    canView,
    rows: historyRows,
    refreshing,
    loading,
    error,
    load,
  } = useRiderBoardData('history');

  const historyListByDate = useMemo(() => {
    const allSuccessful = historyRows.filter((row) => isCompletedStatus(row.deliveryStatus));
    if (!initialDate) return allSuccessful;
    return allSuccessful.filter((row) => toDateKey(row.updatedAt ?? row.createdAt) === initialDate);
  }, [historyRows, initialDate]);

  const historyList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return historyListByDate;
    return historyListByDate.filter((row) => {
      const haystack = [
        row.bookingCode,
        row.receiverName ?? '',
        row.receiverPhone ?? '',
        row.parcelDetails ?? '',
        row.parcelContent ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [historyListByDate, search]);

  const selectedRow = historyRows.find((row) => row.parcelId === selectedParcelId);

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
    <Screen refreshing={refreshing} onRefresh={() => void load()}>
      <PageHeader title="Delivery History" subtitle="Completed rider deliveries" />
      <Button title="Back to Rider Dashboard" variant="secondary" onPress={() => router.back()} />

      <TextField value={search} onChangeText={setSearch} placeholder="Search history..." />

      {error ? <RiderBoardLoadError message={error} onRetry={() => void load()} /> : null}
      {loading ? (
        <View style={styles.listWrap}>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </View>
      ) : error && historyList.length === 0 ? null : historyList.length === 0 ? (
        <AppText variant="subhead" tone="subtle" style={styles.empty}>
          No delivery history found.
        </AppText>
      ) : (
        <View style={styles.listWrap}>
          {historyList.map((item) => (
            <ParcelCard
              key={`history-${item.parcelId}`}
              parcel={doorstepToParcelRow(item)}
              onPress={() => setSelectedParcelId(item.parcelId)}
              actionLabel="Open Parcel"
            />
          ))}
        </View>
      )}

      {selectedRow ? (
        <Card>
          <View style={styles.sectionHead}>
            <AppText variant="headline" style={styles.sectionTitle}>
              Parcel Details
            </AppText>
            <StatusBadge label={String(selectedRow.deliveryStatus)} />
          </View>
          <ParcelInstructions callSender={selectedRow.callSender} />
          <View style={styles.detailList}>
            <DetailRow first label="Booking" value={selectedRow.bookingCode} />
            <DetailRow label="Receiver" value={selectedRow.receiverName ?? '-'} />
            <DetailRow label="Phone" value={selectedRow.receiverPhone ?? '-'} />
            <DetailRow label="Address" value={selectedRow.dropoffAddress ?? '-'} />
            <DetailRow
              label="Total Collected"
              value={formatCedisFromPsw(
                getRiderCollectedPrincipalPsw(selectedRow) +
                  getRiderCollectedDeliveryFeePsw(selectedRow),
              )}
            />
          </View>
          <PaymentBreakdownCard
            deliveryFeePsw={getRiderCollectedDeliveryFeePsw(selectedRow)}
            transitFeePsw={getRiderCollectedPrincipalPsw(selectedRow)}
            senderPaidTransit={false}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: mobileSpacing.sm,
  },
  sectionTitle: { ...mobileTextStyles.headline },
  listWrap: { gap: mobileSpacing.sm + 2 },
  empty: { ...mobileTextStyles.subhead, textAlign: 'center', marginTop: mobileSpacing.sm },
  detailList: { marginTop: -mobileSpacing.xs },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: mobileSpacing.sm,
    paddingVertical: mobileSpacing.sm,
  },
  detailLabel: { ...mobileTextStyles.subhead, flexShrink: 0 },
  detailValue: { ...mobileTextStyles.subhead, fontWeight: '600', flex: 1, textAlign: 'right' },
});
