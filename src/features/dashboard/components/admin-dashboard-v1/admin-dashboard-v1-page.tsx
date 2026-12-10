import { useAdminDashboard } from '../../hooks/use-admin-dashboard';
import { DashboardBarChartCard, DashboardDonutChartCard } from '../dashboard-charts';
import { DashboardDetailCard } from '../dashboard-detail-card';
import { RoleDashboardLayout } from '../role-dashboard-layout';
import { OperationsExceptionsBriefPanel } from './operations-exceptions-brief-panel';

export function AdminDashboardV1Page() {
  const data = useAdminDashboard();
  const { from, to, branchId } = data.scope;
  return (
    <RoleDashboardLayout
      role="admin"
      title="Admin Dashboard"
      description="Consolidated operational and financial visibility with branch and location scope controls."
      exportPrefix="admin-dashboard"
      scope={data.scope}
      metrics={data.metrics}
      loading={data.loading}
      error={data.error}
      onRetry={data.retry}
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardBarChartCard
          title="Top Branch Profit Chart"
          description="Net profitability ranking for top branches."
          seriesName="Net Profit (major units)"
          data={data.topBranchChartData}
        />
        <DashboardDonutChartCard
          title="Exception Mix Chart"
          description="Operational exception categories in selected scope."
          data={data.exceptionChartData}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardDetailCard
          title="Top Branches by Net Profit"
          description="Based on selected date range and branch scope."
          rows={data.topBranchRows}
          empty="No profitability data for current scope."
        />
        <DashboardDetailCard
          title="Exception Snapshot"
          description="Operational and cash exception indicators."
          rows={data.exceptionRows}
        />
      </div>
      <OperationsExceptionsBriefPanel from={from} to={to} branchId={branchId} />
    </RoleDashboardLayout>
  );
}
