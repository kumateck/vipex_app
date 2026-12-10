import { useAccountantDashboard } from '../../hooks/use-accountant-dashboard';
import { DashboardBarChartCard, DashboardDonutChartCard } from '../dashboard-charts';
import { DashboardDetailCard } from '../dashboard-detail-card';
import { RoleDashboardLayout } from '../role-dashboard-layout';

export function AccountantDashboardV1Page() {
  const data = useAccountantDashboard();
  return (
    <RoleDashboardLayout
      role="accountant"
      title="Accountant Dashboard"
      description="Cash confirmations, expense lifecycle, reconciliation status, and accounting report health."
      exportPrefix="accountant-dashboard"
      scope={data.scope}
      metrics={data.metrics}
      loading={data.loading}
      error={data.error}
      onRetry={data.retry}
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardBarChartCard
          title="P&L Chart"
          description="Income vs expense vs net for current scope."
          seriesName="Amount (major units)"
          data={data.financialChartData}
        />
        <DashboardDonutChartCard
          title="Balance Sheet Mix Chart"
          description="Asset/liability/equity composition."
          data={data.balanceMixChartData}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardDetailCard
          title="Cash and Expense Controls"
          description="Tracking confirmation and posting lifecycle quality."
          rows={data.controlRows}
        />
        <DashboardDetailCard
          title="Branch and Ledger Snapshot"
          description="Quick view for consolidation and branch contribution."
          rows={data.ledgerRows}
        />
      </div>
    </RoleDashboardLayout>
  );
}
