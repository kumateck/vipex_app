import { useCashierDashboard } from '../../hooks/use-cashier-dashboard';
import { DashboardBarChartCard, DashboardDonutChartCard } from '../dashboard-charts';
import { DashboardDetailCard } from '../dashboard-detail-card';
import { RoleDashboardLayout } from '../role-dashboard-layout';

export function CashierDashboardV1Page() {
  const data = useCashierDashboard();
  return (
    <RoleDashboardLayout
      role="cashier"
      title="Cashier Dashboard"
      description="Daily collections, payment mix, shift activity, cash variances, and to-be-paid exposure."
      exportPrefix="cashier-dashboard"
      scope={data.scope}
      metrics={data.metrics}
      loading={data.loading}
      error={data.error}
      onRetry={data.retry}
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardDonutChartCard
          title="Payment Mix Chart"
          description="Distribution of cashier collections by payment method."
          data={data.paymentMixData}
        />
        <DashboardBarChartCard
          title="Shift Session Chart"
          description="Open/closed session counts for selected scope."
          seriesName="Sessions"
          data={data.shiftData}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardDetailCard
          title="Payment Mix"
          description="Cashier payment mode totals for selected scope."
          rows={data.paymentMixRows}
        />
        <DashboardDetailCard
          title="Shift and Cash Status"
          description="Session state and cash variance indicators."
          rows={data.statusRows}
        />
      </div>
    </RoleDashboardLayout>
  );
}
