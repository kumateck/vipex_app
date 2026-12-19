import { FlatList, StyleSheet, View } from 'react-native';
import type { DailySale, MyDailySalesReport } from '@/shared/reporting';
import {
  AppText,
  Card,
  DateField,
  Notice,
  Screen,
  ScreenHeader,
  SkeletonCard,
} from '@mobile/components/ui/v2';
import { router } from '@mobile/navigation/router-compat';
import { mobileSpacing } from '@mobile/theme/layout';
import { useMyDailySales } from '../../hooks';
import { formatReportMoney } from '../../utils';
import { DailySaleCard } from './daily-sale-card';

function Summary({ report }: { report: MyDailySalesReport }) {
  const { totals, byMethod } = report;
  return (
    <Card>
      <AppText variant="headline">Gross payments · {formatReportMoney(totals.grossPsw)}</AppText>
      <AppText variant="footnote">
        Net {formatReportMoney(totals.netPsw)} · Tax {formatReportMoney(totals.taxPsw)}
      </AppText>
      <AppText variant="footnote">Credit issued · {formatReportMoney(totals.creditPsw)}</AppText>
      {byMethod.map((item) => (
        <AppText key={item.method} variant="subhead">
          {item.label} ({item.payments}) · {formatReportMoney(item.grossPsw)}
        </AppText>
      ))}
      <AppText variant="footnote" tone="muted">
        {totals.posted} posted · {totals.voided} voided and excluded from totals
      </AppText>
    </Card>
  );
}

const renderSale = ({ item }: { item: DailySale }) => <DailySaleCard row={item} />;
const paymentKey = (row: DailySale) => row.kind + row.id;

export function MyDailySalesScreen() {
  const sales = useMyDailySales();
  return (
    <Screen
      scrollable={false}
      contentStyle={styles.screen}
      header={
        <ScreenHeader title="My Daily Sales" subtitle={sales.branch} onBack={() => router.back()} />
      }
    >
      {sales.allowed ? (
        <FlatList
          contentContainerStyle={styles.content}
          data={sales.report?.transactions ?? []}
          keyExtractor={paymentKey}
          renderItem={renderSale}
          refreshing={sales.loading && Boolean(sales.report)}
          onRefresh={sales.refresh}
          ListHeaderComponent={
            <View style={styles.stack}>
              <DateField
                label="Transaction date (GMT)"
                value={sales.date}
                onChange={sales.setDate}
              />
              {sales.error ? (
                <Notice
                  tone="danger"
                  message={sales.error}
                  actionLabel="Retry"
                  onAction={sales.refresh}
                />
              ) : null}
              {sales.report ? <Summary report={sales.report} /> : null}
            </View>
          }
          ListEmptyComponent={
            sales.loading ? (
              <SkeletonCard lines={3} />
            ) : sales.error ? null : (
              <AppText tone="muted">No sales recorded for this date.</AppText>
            )
          }
        />
      ) : (
        <Notice tone="warning" message="Cashier access is required." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: 0, paddingBottom: 0 },
  content: { gap: mobileSpacing.md, paddingVertical: mobileSpacing.lg },
  stack: { gap: mobileSpacing.md },
});
