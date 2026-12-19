import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { dailySaleDetails, type DailySale } from '@/shared/reporting';
import { AppText, Card, StatusBadge } from '@mobile/components/ui/v2';
import { mobileSpacing } from '@mobile/theme/layout';
import { formatReportMoney } from '../../utils';
import { CashierReportDetailLine } from './cashier-report-detail-line';

export const DailySaleCard = memo(function DailySaleCard({ row }: { row: DailySale }) {
  const details = dailySaleDetails(row);
  return (
    <Card>
      <View style={styles.heading}>
        <AppText variant="headline" weight="700" tone={row.voidedAt ? 'muted' : 'success'}>
          {formatReportMoney(row.grossAmountPsw)}
        </AppText>
        <StatusBadge
          label={details.status}
          tone={row.voidedAt ? 'danger' : row.kind === 'credit' ? 'info' : 'success'}
        />
      </View>
      <AppText variant="footnote" tone="muted">
        {details.time} · {details.methodLabel}
        {row.kind === 'payment' ? ` · ${details.paidBy} paid` : ''}
      </AppText>
      <CashierReportDetailLine
        label="Booking"
        value={row.bookingCode}
        secondary={row.trackingCode}
      />
      <CashierReportDetailLine label="Route" value={details.route} />
      <CashierReportDetailLine label="Charge" value={details.charge} secondary={details.module} />
      <CashierReportDetailLine
        label={row.receiptNo?.trim() ? 'Receipt' : 'Transaction'}
        value={details.reference}
      />
    </Card>
  );
});

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: mobileSpacing.sm,
  },
});
