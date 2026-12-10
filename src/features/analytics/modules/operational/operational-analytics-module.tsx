import { AnalyticsDonutChartCard } from '../../components/chart-card';
import { MetricCard } from '../../components/metric-card';
import { ModuleNotice, NO_PARCEL_REPORT } from '../../components/module-notice';
import { AnalyticsSection } from '../../components/section';
import type { AnalyticsSource, ParcelAnalyticsData } from '../../types/analytics-data.types';

function hours(value: number | null) {
  return value === null ? '-' : `${value.toFixed(1)} h`;
}

export function OperationalAnalyticsModule({
  source,
}: {
  source: AnalyticsSource<ParcelAnalyticsData>;
}) {
  const data = source.data;
  return (
    <AnalyticsSection
      title="Operational Analytics"
      description="Parcel pipeline, ageing and time to receipt."
    >
      {!source.allowed ? <ModuleNotice>{NO_PARCEL_REPORT}</ModuleNotice> : null}
      {source.allowed && data ? (
        <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="In Transit" value={data.inTransit} />
            <MetricCard label="Uncollected 7+ Days" value={data.uncollected7Days} />
            <MetricCard label="Avg Booking to Receipt" value={hours(data.averageReceiptHours)} />
            <MetricCard label="Avg Parcel Age" value={`${data.averageAgeDays.toFixed(1)} days`} />
          </div>
          <AnalyticsDonutChartCard
            title="Parcel Status Breakdown"
            description="Current status of the parcels booked in the period."
            data={data.statusBreakdown}
          />
        </>
      ) : null}
    </AnalyticsSection>
  );
}
