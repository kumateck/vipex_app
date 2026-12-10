import { formatPercent } from '@/features/dashboard/utils/formatters';
import { AnalyticsBarChartCard } from '../../components/chart-card';
import { MetricCard } from '../../components/metric-card';
import { ModuleNotice, NO_PARCEL_REPORT } from '../../components/module-notice';
import { AnalyticsSection } from '../../components/section';
import type { AnalyticsSource, ParcelAnalyticsData } from '../../types/analytics-data.types';

export function BranchAnalyticsModule({
  source,
}: {
  source: AnalyticsSource<ParcelAnalyticsData>;
}) {
  const data = source.data;
  return (
    <AnalyticsSection
      title="Branch Analytics"
      description="Branch-level parcel throughput and delivery completion."
    >
      {!source.allowed ? <ModuleNotice>{NO_PARCEL_REPORT}</ModuleNotice> : null}
      {source.allowed && data ? (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            <MetricCard
              label="Delivery Completion"
              value={formatPercent(data.completionRatePercent / 100)}
            />
            <MetricCard label="Branches" value={data.branchCount} />
            <MetricCard label="Parcel Throughput" value={data.booked + (data.received ?? 0)} />
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <AnalyticsBarChartCard
              title="Branch Completion Rate"
              description="Share of booked parcels delivered (%), top five branches."
              seriesName="Completion %"
              data={data.branchCompletion}
            />
            <AnalyticsBarChartCard
              title="Booked vs Received"
              description="Parcels booked from and received at the scope."
              seriesName="Parcels"
              data={[
                { label: 'Booked', value: data.booked },
                { label: 'Received', value: data.received ?? 0 },
              ]}
            />
          </div>
        </>
      ) : null}
    </AnalyticsSection>
  );
}
