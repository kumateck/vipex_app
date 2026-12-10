import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AnalyticsBarChartCard, AnalyticsLineChartCard } from '../../components/chart-card';
import { MetricCard } from '../../components/metric-card';
import { ModuleNotice, NO_PARCEL_REPORT } from '../../components/module-notice';
import { AnalyticsSection } from '../../components/section';
import type { AnalyticsSource, ParcelAnalyticsData } from '../../types/analytics-data.types';

const ALERTS = [
  { key: 'uncollected7Days', label: 'Uncollected 7+ days' },
  { key: 'returned', label: 'Returned' },
  { key: 'cancelled', label: 'Cancelled' },
] as const;

export function DefaultAnalyticsModule({
  source,
}: {
  source: AnalyticsSource<ParcelAnalyticsData>;
}) {
  const data = source.data;
  if (!source.allowed) {
    return (
      <AnalyticsSection title="Parcel Summary" description="Parcels for the selected scope.">
        <ModuleNotice>{NO_PARCEL_REPORT}</ModuleNotice>
      </AnalyticsSection>
    );
  }
  if (!data) return null;
  return (
    <div className="space-y-4">
      <AnalyticsSection
        title="Parcel Summary"
        description="Parcels booked from and received at the selected scope in the period."
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Parcels Booked" value={data.booked} />
          <MetricCard label="Parcels Received" value={data.received ?? '-'} />
          <MetricCard label="Parcels Delivered" value={data.delivered} />
          <MetricCard label="Awaiting Pickup" value={data.awaitingPickup} />
        </div>
      </AnalyticsSection>

      <AnalyticsSection title="Alerts" description="Parcels needing attention.">
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">Exceptions</CardTitle>
            <CardDescription>Booked parcels in the period by exception.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm md:grid-cols-3">
            {ALERTS.map((alert) => (
              <div
                key={alert.key}
                className="flex items-center justify-between rounded-md border p-3"
              >
                <span>{alert.label}</span>
                <strong>{data[alert.key]}</strong>
              </div>
            ))}
          </CardContent>
        </Card>
      </AnalyticsSection>

      <div className="grid gap-3 lg:grid-cols-2">
        <AnalyticsSection title="Activity Trend" description="Parcels booked per day.">
          <AnalyticsLineChartCard
            title="Parcels Booked"
            description="Daily parcel bookings in the period."
            data={data.trend}
          />
        </AnalyticsSection>
        <AnalyticsSection title="Branch Activity" description="Top branches by parcels booked.">
          <AnalyticsBarChartCard
            title="Top Branches by Parcel Volume"
            description="The five branches that booked the most parcels."
            seriesName="Parcels"
            data={data.topBranchesByVolume}
          />
        </AnalyticsSection>
      </div>
    </div>
  );
}
