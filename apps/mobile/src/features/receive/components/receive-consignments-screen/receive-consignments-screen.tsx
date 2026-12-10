import { useCallback, useEffect, useState } from 'react';
import { AppText, Card, EmptyState, Screen, SkeletonCard } from '@mobile/components/ui/v2';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from '@mobile/navigation/router-compat';
import {
  listIncomingConsignments,
  type IncomingConsignment,
} from '@mobile/features/receive/services/consignments-api';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifyError } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { canViewIncomingConsignments } from '@mobile/lib/permissions';
import { hapticTap } from '@mobile/lib/haptics';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

const CONSIGNMENT_STATUS = {
  OPEN: 0,
  CLOSED: 1,
  CLOSED_WITH_EXCEPTIONS: 2,
} as const;

function StatusChip({ item }: { item: IncomingConsignment }) {
  const { theme } = useAppearance();
  const tone =
    item.status === CONSIGNMENT_STATUS.CLOSED_WITH_EXCEPTIONS
      ? theme.colors.danger
      : item.status === CONSIGNMENT_STATUS.CLOSED
        ? theme.colors.success
        : theme.colors.warning;
  const label =
    item.status === CONSIGNMENT_STATUS.CLOSED_WITH_EXCEPTIONS
      ? 'Closed with exceptions'
      : item.status === CONSIGNMENT_STATUS.CLOSED
        ? 'Closed'
        : 'Open';
  return (
    <View style={[styles.chip, { backgroundColor: `${tone}22`, borderColor: tone }]}>
      <Text style={[styles.chipText, { color: tone }]}>{label}</Text>
    </View>
  );
}

export function ReceiveConsignmentsScreen() {
  const { theme } = useAppearance();
  const { session, withAuth } = useAuth();
  const permissions = session.user?.permissions ?? [];
  const canView = canViewIncomingConsignments(permissions);
  const companyId = session.user?.company?.id ?? session.user?.companyId;
  const branchId = session.user?.branch?.id ?? session.user?.branchId;

  const [rows, setRows] = useState<IncomingConsignment[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!companyId || !branchId) return;
    setLoading(true);
    try {
      const data = await withAuth((token) =>
        listIncomingConsignments(token, { companyId, destinationId: branchId }),
      );
      setRows(data);
    } catch (err) {
      notifyError(
        'Load failed',
        getMobileErrorMessage(err, 'Unable to load incoming consignments'),
      );
    } finally {
      setLoading(false);
    }
  }, [branchId, companyId, withAuth]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!canView) {
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to access consignment receiving."
        />
      </Screen>
    );
  }

  return (
    <Screen refreshing={loading} onRefresh={() => void load()}>
      <AppText variant="title1" style={styles.title}>
        Incoming Consignments
      </AppText>
      <AppText variant="subhead" tone="subtle" style={styles.subtitle}>
        Consignments dispatched to your branch. Open one to scan parcels against its checklist.
      </AppText>

      {loading ? (
        <View style={styles.list}>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
        </View>
      ) : rows.length === 0 ? (
        <AppText variant="subhead" tone="subtle" style={styles.empty}>
          No incoming consignments yet.
        </AppText>
      ) : (
        <View style={styles.list}>
          {rows.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => {
                router.push(`/(app)/receive-consignment/${item.id}`);
                void hapticTap();
              }}
            >
              <Card>
                <View style={styles.rowHead}>
                  <AppText variant="headline" style={styles.code}>
                    {item.code}
                  </AppText>
                  <StatusChip item={item} />
                </View>
                <AppText variant="caption1" tone="subtle" style={styles.meta}>
                  From {item.sourceName}
                </AppText>
                <Text style={[styles.progress, { color: theme.colors.secondary }]}>
                  {item.arrived} of {item.total} arrived
                </Text>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...mobileTextStyles.title1 },
  subtitle: { ...mobileTextStyles.subhead, marginTop: -2, marginBottom: mobileSpacing.xs },
  list: { gap: mobileSpacing.sm + 2 },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: mobileSpacing.sm,
  },
  code: { ...mobileTextStyles.headline },
  meta: { ...mobileTextStyles.caption1, marginTop: 2 },
  progress: { ...mobileTextStyles.subhead, fontWeight: '700', marginTop: mobileSpacing.xs },
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: mobileRadius.sm,
    paddingHorizontal: mobileSpacing.sm,
    paddingVertical: 4,
  },
  chipText: { ...mobileTextStyles.caption2, fontWeight: '700' },
  empty: { ...mobileTextStyles.subhead, textAlign: 'center', marginTop: mobileSpacing.lg + 2 },
});
