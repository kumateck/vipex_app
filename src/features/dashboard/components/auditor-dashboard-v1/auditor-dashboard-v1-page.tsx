import { useAuditorDashboard } from '../../hooks/use-auditor-dashboard';
import { DashboardBarChartCard, DashboardDonutChartCard } from '../dashboard-charts';
import { DashboardDetailCard, DashboardEventsCard } from '../dashboard-detail-card';
import { RoleDashboardLayout } from '../role-dashboard-layout';

export function AuditorDashboardV1Page() {
  const data = useAuditorDashboard();
  return (
    <RoleDashboardLayout
      role="auditor"
      title="Auditor Dashboard"
      description="Governance analytics across audit trail activity, cash variance, expenses, and reconciliation."
      exportPrefix="auditor-dashboard"
      scope={data.scope}
      metrics={data.metrics}
      loading={data.loading}
      error={data.error}
      onRetry={data.retry}
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardBarChartCard
          title="Audit Signals Chart"
          description="Volume of key audit signal categories."
          seriesName="Count"
          data={data.auditSignalData}
        />
        <DashboardDonutChartCard
          title="Financial Risk Mix Chart"
          description="Shortage, overage, and reconciliation variance mix."
          data={data.financialRiskMixData}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardDetailCard
          title="Cash and Expense Exceptions"
          description="Cross-check indicators from accounting control reports."
          rows={data.exceptionRows}
        />
        <DashboardEventsCard
          title="Recent High-Risk Audit Events"
          description="Latest high-risk events based on action/message heuristics."
          events={data.highRiskEvents}
          empty="No high-risk events for current scope."
        />
      </div>
    </RoleDashboardLayout>
  );
}
