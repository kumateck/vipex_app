import { Badge } from '@/components/ui/badge';
import { useHrManagerDashboard } from '../../hooks/use-hr-manager-dashboard';
import { DashboardBarChartCard, DashboardDonutChartCard } from '../dashboard-charts';
import { DashboardDetailCard } from '../dashboard-detail-card';
import { RoleDashboardLayout } from '../role-dashboard-layout';
import { PayrollCycleSelect } from './payroll-cycle-select';

export function HRManagerDashboardV1Page() {
  const data = useHrManagerDashboard();
  return (
    <RoleDashboardLayout
      role="hr-manager"
      title="HR Manager Dashboard"
      description="Workforce analytics for headcount, attendance, leave pipeline, and payroll inputs."
      exportPrefix="hr-manager-dashboard"
      scope={data.scope}
      metrics={data.metrics}
      loading={data.loading}
      error={data.error}
      onRetry={data.retry}
      extraFilters={
        <PayrollCycleSelect
          cycles={data.cycle.cycles}
          value={data.cycle.selectedId}
          onChange={data.cycle.setCycleId}
          disabled={!data.canViewPayrollCycles}
        />
      }
      extraBadges={<Badge variant="secondary">Payroll cycle: {data.cycle.label}</Badge>}
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardBarChartCard
          title="Attendance Activity Chart"
          description="Attendance movement for the selected range."
          seriesName="Count"
          data={data.attendanceChartData}
        />
        <DashboardDonutChartCard
          title="HR Workload Mix Chart"
          description="Relative operational load across HR queues."
          data={data.workloadChartData}
        />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <DashboardDetailCard
          title="Attendance and Leave Snapshot"
          description="Core workforce reliability indicators."
          rows={data.attendanceRows}
        />
        <DashboardDetailCard
          title="Payroll Inputs Snapshot"
          description="Overtime and adjustments for the selected payroll cycle."
          rows={data.payrollRows}
        />
      </div>
    </RoleDashboardLayout>
  );
}
