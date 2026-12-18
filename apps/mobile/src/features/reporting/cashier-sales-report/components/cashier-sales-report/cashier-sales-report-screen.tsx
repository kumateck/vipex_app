import { MyDailySalesScreen } from './my-daily-sales-screen';
import { useMemo } from 'react';
import { EmptyState, Screen } from '@mobile/components/ui/v2';
import { StyleSheet } from 'react-native';
import { useLocalSearchParams } from '@mobile/navigation/router-compat';
import { useCashierSalesReport } from '../../hooks';
import { CashierReportHeader } from './cashier-report-header';
import {
  CashierReportResultsList,
  paymentListItems,
  toBePaidListItems,
} from './cashier-report-results-list';

function CashierSalesReportContent({ initialDate }: { initialDate?: string }) {
  const sales = useCashierSalesReport(initialDate);
  const items = useMemo(
    () =>
      sales.tab === 'payments'
        ? paymentListItems(sales.report?.transactions ?? [])
        : toBePaidListItems(sales.report?.toBePaidRows ?? []),
    [sales.report, sales.tab],
  );

  if (!sales.canView) {
    return (
      <Screen scrollable={false} contentStyle={styles.screen}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="Your role does not have permission to view cashier shift reports."
        />
      </Screen>
    );
  }

  return (
    <Screen scrollable={false} contentStyle={styles.screen}>
      <CashierReportResultsList
        header={<CashierReportHeader sales={sales} />}
        items={items}
        loading={sales.loading}
        refreshing={sales.refreshing}
        emptyMessage={
          sales.tab === 'payments'
            ? 'No sender or receiver payments were recorded for this session open date.'
            : 'No To Be Paid parcels were created for this session open date.'
        }
        onRefresh={sales.refresh}
      />
    </Screen>
  );
}

export function CashierSalesReportScreen() {
  const params = useLocalSearchParams<{ date?: string; view?: string }>();
  if (params.view === 'daily') return <MyDailySalesScreen />;
  const initialDate = typeof params.date === 'string' ? params.date : undefined;
  return <CashierSalesReportContent key={initialDate ?? 'today'} initialDate={initialDate} />;
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 0, paddingTop: 0 },
});
