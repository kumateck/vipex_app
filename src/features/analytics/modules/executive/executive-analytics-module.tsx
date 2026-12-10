import { formatMoneyPsw, formatPercent } from '@/features/dashboard/utils/formatters';
import { gated } from '@/features/dashboard/utils/dashboard-queries';
import { AnalyticsBarChartCard, AnalyticsDonutChartCard } from '../../components/chart-card';
import { MetricCard } from '../../components/metric-card';
import { AnalyticsSection } from '../../components/section';
import type {
  AnalyticsSource,
  CashAnalyticsData,
  ParcelAnalyticsData,
  ProfitAnalyticsData,
} from '../../types/analytics-data.types';

type Props = {
  profit: AnalyticsSource<ProfitAnalyticsData>;
  parcels: AnalyticsSource<ParcelAnalyticsData>;
  cash: AnalyticsSource<CashAnalyticsData>;
};

function growth(value: number | null | undefined) {
  return value === null || value === undefined ? '-' : formatPercent(value / 100);
}

/** Income, profit, parcel growth and payment mix; each figure needs its report permission. */
export function ExecutiveAnalyticsModule({ profit, parcels, cash }: Props) {
  return (
    <AnalyticsSection
      title="Executive Analytics"
      description="Income, profit and growth across the selected scope. Figures you lack the report permission for show a dash."
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Income"
          value={gated(profit.allowed, formatMoneyPsw(profit.data?.incomePsw))}
        />
        <MetricCard
          label="Net Profit"
          value={gated(profit.allowed, formatMoneyPsw(profit.data?.netProfitPsw))}
        />
        <MetricCard
          label="Parcel Volume Growth"
          value={gated(parcels.allowed, growth(parcels.data?.volumeGrowthPercent))}
        />
        <MetricCard
          label="Parcels Booked"
          value={gated(parcels.allowed, parcels.data?.booked ?? 0)}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <AnalyticsBarChartCard
          title="Income by Branch"
          description="Top five branches by income (GH₵)."
          seriesName="Income"
          data={profit.data?.revenueByBranch ?? []}
        />
        <AnalyticsDonutChartCard
          title="Payment Mix"
          description="Cash, mobile money and credit takings (GH₵)."
          data={cash.data?.paymentSplit ?? []}
        />
      </div>
    </AnalyticsSection>
  );
}
