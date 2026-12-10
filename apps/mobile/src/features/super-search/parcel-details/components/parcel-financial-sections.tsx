import { StyleSheet, View } from 'react-native';
import { AppText, Card } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { ParcelFullDetails } from '@mobile/types/parcels';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { formatCedis, formatDate, paymentMethodLabel, personName } from '../utils';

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

export function ParcelFinancialSections({ details }: { details: ParcelFullDetails }) {
  const { theme } = useAppearance();

  return (
    <>
      {details.payments.length ? (
        <Card>
          <AppText variant="title3" style={styles.title}>
            Payments
          </AppText>
          <View style={styles.detailList}>
            <DetailRow first label="Count" value={String(details.payments.length)} />
            <DetailRow
              label="Total Paid"
              value={formatCedis(
                details.payments.reduce((sum, payment) => sum + (payment.grossAmountPsw ?? 0), 0),
              )}
            />
          </View>
          {details.payments.map((payment) => (
            <View
              key={payment.id}
              style={[styles.recordItem, { backgroundColor: theme.colors.cardMuted }]}
            >
              <View style={styles.detailList}>
                <DetailRow first label="Amount" value={formatCedis(payment.grossAmountPsw)} />
                <DetailRow label="Method" value={paymentMethodLabel(payment.method)} />
                <DetailRow label="Received" value={formatDate(payment.receivedAt)} />
                <DetailRow label="Receipt" value={payment.receiptNo ?? '-'} />
                <DetailRow
                  label="Received By"
                  value={personName(details.userNames, payment.cashierUserId)}
                />
                {payment.notes ? <DetailRow label="Notes" value={payment.notes} /> : null}
                {payment.voidedAt ? (
                  <View
                    style={[
                      styles.detailRow,
                      {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: theme.colors.separator,
                      },
                    ]}
                  >
                    <AppText variant="subhead" tone="subtle" style={styles.detailLabel}>
                      Voided
                    </AppText>
                    <AppText variant="subhead" tone="danger" style={styles.detailValue}>
                      {`${formatDate(payment.voidedAt)} by ${personName(details.userNames, payment.voidedBy)} (${payment.voidReason ?? 'No reason'})`}
                    </AppText>
                  </View>
                ) : null}
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      {details.storageWaivers?.length ? (
        <Card>
          <AppText variant="title3" style={styles.title}>
            Storage Waivers
          </AppText>
          <View style={styles.detailList}>
            <DetailRow first label="Count" value={String(details.storageWaivers.length)} />
          </View>
          {details.storageWaivers.map((entry) => (
            <View
              key={entry.id}
              style={[styles.recordItem, { backgroundColor: theme.colors.cardMuted }]}
            >
              <View style={styles.detailList}>
                <DetailRow first label="Waived Amount" value={formatCedis(entry.waivedAmountPsw)} />
                <DetailRow label="Reason" value={entry.reason} />
                <DetailRow label="Waived By" value={entry.waivedByName ?? '-'} />
                <DetailRow label="Waived At" value={formatDate(entry.waivedAt)} />
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      {details.storageSettlement ? (
        <Card>
          <AppText variant="title3" style={styles.title}>
            Storage Settlement
          </AppText>
          <View style={styles.detailList}>
            <DetailRow
              first
              label="Accrued"
              value={formatCedis(details.storageSettlement.accruedPsw)}
            />
            <DetailRow label="Paid" value={formatCedis(details.storageSettlement.paidPsw)} />
            <DetailRow label="Waived" value={formatCedis(details.storageSettlement.waivedPsw)} />
            <DetailRow
              label="Outstanding"
              value={formatCedis(details.storageSettlement.outstandingPsw)}
            />
          </View>
        </Card>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  title: { ...mobileTextStyles.title3 },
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
  recordItem: {
    borderRadius: mobileRadius.md,
    paddingHorizontal: mobileSpacing.md,
    marginTop: mobileSpacing.xs,
  },
});
