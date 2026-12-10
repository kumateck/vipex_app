import { useItDashboard } from '../../hooks/use-it-dashboard';
import { DashboardBarChartCard, DashboardDonutChartCard } from '../dashboard-charts';
import { DashboardDetailCard, DashboardEventsCard } from '../dashboard-detail-card';
import { RoleDashboardLayout } from '../role-dashboard-layout';

export function ITDashboardV1Page() {
  const data = useItDashboard();
  return (
    <RoleDashboardLayout
      role="it"
      title="IT Dashboard"
      description="Platform governance analytics for access changes, module state, and security-sensitive activity."
      exportPrefix="it-dashboard"
      scope={data.scope}
      metrics={data.metrics}
      loading={data.loading}
      error={data.error}
      onRetry={data.retry}
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardBarChartCard
          title="Security Activity Chart"
          description="Key IT governance activity counts."
          seriesName="Events"
          data={data.securityActivityData}
        />
        <DashboardDonutChartCard
          title="Module State Chart"
          description="Enabled/disabled/core module composition."
          data={data.moduleStateData}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardDetailCard
          title="Access and Module State"
          description="Current control-plane state in selected scope window."
          rows={data.stateRows}
        />
        <DashboardEventsCard
          title="Recent Tech Audit Events"
          description="Latest user, role, permission, and module related events."
          events={data.techEvents}
          empty="No technical audit events for current scope."
        />
      </div>
    </RoleDashboardLayout>
  );
}
