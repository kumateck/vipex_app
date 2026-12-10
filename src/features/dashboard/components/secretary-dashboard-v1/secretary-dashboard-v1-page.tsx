import { useSecretaryDashboard } from '../../hooks/use-secretary-dashboard';
import { DashboardBarChartCard, DashboardDonutChartCard } from '../dashboard-charts';
import { DashboardDetailCard } from '../dashboard-detail-card';
import { RoleDashboardLayout } from '../role-dashboard-layout';

export function SecretaryDashboardV1Page() {
  const data = useSecretaryDashboard();
  return (
    <RoleDashboardLayout
      role="secretary"
      title="Secretary Dashboard"
      description="Service desk visibility for destination flow, uncollected parcels, and delivery pipeline."
      exportPrefix="secretary-dashboard"
      scope={data.scope}
      metrics={data.metrics}
      loading={data.loading}
      error={data.error}
      onRetry={data.retry}
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardBarChartCard
          title="Delivery Pipeline Chart"
          description="Delivery flow counts for current scope."
          seriesName="Parcels"
          data={data.deliveryStatusData}
        />
        <DashboardDonutChartCard
          title="Destination Mix Chart"
          description="Top destination branches by parcel count."
          data={data.destinationMixData}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardDetailCard
          title="Top Destinations"
          description="Destination branches by parcel volume."
          rows={data.destinationRows}
          empty="No destination data in current scope."
        />
        <DashboardDetailCard
          title="Service Board Snapshot"
          description="Quick operational view for front-office follow up."
          rows={data.serviceRows}
        />
      </div>
    </RoleDashboardLayout>
  );
}
