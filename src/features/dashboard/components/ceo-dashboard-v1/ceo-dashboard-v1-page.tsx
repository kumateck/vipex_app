import { useCeoDashboard } from '../../hooks/use-ceo-dashboard';
import { DashboardBarChartCard, DashboardDonutChartCard } from '../dashboard-charts';
import { DashboardDetailCard } from '../dashboard-detail-card';
import { RoleDashboardLayout } from '../role-dashboard-layout';
import { ExecutiveInsightsPanel } from './executive-insights-panel';
import { ManagementDailyBriefPanel } from './management-daily-brief-panel';

export function CEODashboardV1Page() {
  const data = useCeoDashboard();
  const { from, to, branchId } = data.scope;
  return (
    <RoleDashboardLayout
      role="ceo"
      title="CEO Dashboard"
      description="Executive view of profitability, liquidity, delivery performance, and customer credit risk."
      exportPrefix="ceo-dashboard"
      scope={data.scope}
      metrics={data.metrics}
      loading={data.loading}
      error={data.error}
      onRetry={data.retry}
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardBarChartCard
          title="Executive Trend Chart"
          description="Revenue, net profit, and cashflow in one view."
          seriesName="Amount (major units)"
          data={data.executiveChartData}
        />
        <DashboardDonutChartCard
          title="Credit Aging Mix Chart"
          description="Credit exposure bucket distribution."
          data={data.creditAgingChartData}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardDetailCard
          title="Branch Leaderboard"
          description="Top branches by net profitability for selected scope."
          rows={data.leaderboardRows}
          empty="No branch profitability data available."
        />
        <DashboardDetailCard
          title="Risk and Service Snapshot"
          description="Executive-level risk exposure and service trend checks."
          rows={data.riskRows}
        />
      </div>
      <ExecutiveInsightsPanel from={from} to={to} branchId={branchId} />
      <ManagementDailyBriefPanel />
    </RoleDashboardLayout>
  );
}
