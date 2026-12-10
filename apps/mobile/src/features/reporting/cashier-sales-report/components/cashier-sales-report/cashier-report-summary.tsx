import { useDeliveryCollectionSummary } from '../../hooks';
import { AppText, Card } from '@mobile/components/ui/v2';
import { StyleSheet, Text, View } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { CashierSalesReport } from '../../types';
import { formatReportMoney } from '../../utils';

function Total({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <View style={styles.total}>
      <AppText variant="caption1" tone="muted" style={styles.label}>
        {label}
      </AppText>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.value, { color: accent }]}>
        {value}
      </Text>
    </View>
  );
}

export function CashierReportSummary({ report }: { report: CashierSalesReport | null }) {
  const collections = useDeliveryCollectionSummary(report);
  const { theme } = useAppearance();
  return (
    <Card>
      <View style={styles.heading}>
        <AppText variant="subhead" style={styles.title}>
          Report totals
        </AppText>
        <AppText variant="caption2" tone="muted" style={styles.count}>
          {report?.totals.sessions ?? 0} session · {report?.totals.transactions ?? 0} payments
        </AppText>
      </View>
      <View style={styles.grid}>
        <Total
          label="Payments"
          value={formatReportMoney(report?.totals.grossPsw)}
          accent={theme.colors.success}
        />
        <Total
          label="Outstanding To Be Paid"
          value={formatReportMoney(report?.totals.toBePaidPsw)}
          accent={theme.colors.warning}
        />
        <Total
          label="Sender paid"
          value={formatReportMoney(report?.cashierTypeTotals.senderPsw)}
          accent={theme.colors.primary}
        />
        <Total
          label="Receiver paid"
          value={formatReportMoney(report?.cashierTypeTotals.receiverPsw)}
          accent={theme.colors.secondary}
        />
      </View>
      {collections.visible ? (
        <>
          <Text style={[styles.title, { color: theme.colors.text, marginTop: mobileSpacing.md }]}>
            Delivery cashier collections
          </Text>
          <View style={styles.grid}>
            <Total
              label="Delivery fees received"
              value={formatReportMoney(collections.deliveryFeeReceivedPsw)}
              accent={theme.colors.primary}
            />
            <Total
              label="To Be Paid received"
              value={formatReportMoney(collections.toBePaidReceivedPsw)}
              accent={theme.colors.success}
            />
          </View>
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: mobileSpacing.sm,
  },
  title: { ...mobileTextStyles.subhead, fontWeight: '700' },
  count: { ...mobileTextStyles.caption2, textAlign: 'right' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: mobileSpacing.md },
  total: { width: '50%', minWidth: 0, paddingRight: mobileSpacing.sm, gap: 1 },
  label: { ...mobileTextStyles.caption1 },
  value: { fontSize: 17, lineHeight: 22, fontWeight: '800', letterSpacing: -0.15 },
});
