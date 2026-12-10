import { formatMoneyPsw } from '@/features/dashboard/utils/formatters';
import { AnalyticsBarChartCard, AnalyticsDonutChartCard } from '../../components/chart-card';
import { MetricCard } from '../../components/metric-card';
import { ModuleNotice, NO_CASH_REPORT } from '../../components/module-notice';
import { AnalyticsSection } from '../../components/section';
import type { AnalyticsSource, CashAnalyticsData } from '../../types/analytics-data.types';
import { CashSessionsTable } from './cash-sessions-table';

export function FinancialAnalyticsModule({
  source,
}: {
  source: AnalyticsSource<CashAnalyticsData>;
}) {
  const data = source.data;
  return (
    <AnalyticsSection
      title="Financial Analytics"
      description="Cashier takings, payment mix and tax for the selected scope."
    >
      {!source.allowed ? <ModuleNotice>{NO_CASH_REPORT}</ModuleNotice> : null}
      {source.allowed && data ? (
        <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Gross Takings" value={formatMoneyPsw(data.grossPsw)} />
            <MetricCard label="Net Takings" value={formatMoneyPsw(data.netPsw)} />
            <MetricCard label="Tax" value={formatMoneyPsw(data.taxPsw)} />
            <MetricCard label="Transactions" value={data.transactions} />
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <AnalyticsBarChartCard
              title="Gross, Net and Tax"
              description="Shift takings in the period (GH₵)."
              seriesName="Amount"
              data={data.amounts}
            />
            <AnalyticsDonutChartCard
              title="Payment Mix"
              description="Cash, mobile money and credit takings (GH₵)."
              data={data.paymentSplit}
            />
          </div>
          <CashSessionsTable rows={data.rows} />
        </>
      ) : null}
    </AnalyticsSection>
  );
}
