import { formatMoneyPsw } from '@/features/dashboard/utils/formatters';
import { AnalyticsDonutChartCard } from '../../components/chart-card';
import { MetricCard } from '../../components/metric-card';
import { ModuleNotice } from '../../components/module-notice';
import { AnalyticsSection } from '../../components/section';
import type { AnalyticsSource, PersonalAnalyticsData } from '../../types/analytics-data.types';

/** The signed-in user's own recorded work for the chosen range. */
export function PersonalAnalyticsModule({
  source,
}: {
  source: AnalyticsSource<PersonalAnalyticsData>;
}) {
  const data = source.data;
  return (
    <AnalyticsSection
      title="Personal Analytics"
      description="Your own recorded work in the period, across all branches."
    >
      {!source.allowed ? (
        <ModuleNotice>Personal figures need the personal analytics permission.</ModuleNotice>
      ) : null}
      {source.allowed && data ? (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            <MetricCard label="Parcels Booked" value={data.parcels.booked} />
            <MetricCard label="Parcels Received" value={data.parcels.received} />
            <MetricCard label="Parcels Handed Over" value={data.parcels.handedOver} />
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Payments Taken" value={data.takings.payments} />
            <MetricCard label="Gross Takings" value={formatMoneyPsw(data.takings.grossPsw)} />
            <MetricCard
              label="Shift Sessions"
              value={`${data.shifts.sessions} (${data.shifts.completed} completed)`}
            />
            <MetricCard
              label="Home Deliveries"
              value={`${data.deliveries.completed} done, ${data.deliveries.returned} returned`}
            />
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="grid content-start gap-3 sm:grid-cols-2">
              <MetricCard
                label="Calls Made"
                value={`${data.calls.made} (${data.calls.madeAnswered} answered)`}
              />
              <MetricCard label="Calls Answered" value={data.calls.answered} />
              <MetricCard label="Deliveries Assigned" value={data.deliveries.assigned} />
            </div>
            <AnalyticsDonutChartCard
              title="Takings by Method"
              description="Gross takings you recorded, by payment method (GH₵)."
              data={data.takings.byMethod}
            />
          </div>
        </>
      ) : null}
    </AnalyticsSection>
  );
}
