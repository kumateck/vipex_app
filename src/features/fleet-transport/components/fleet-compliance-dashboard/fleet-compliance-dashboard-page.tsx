import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage, SummaryStrip } from '@/shared/layout';
import type { FleetComplianceDashboardAlert } from '../../api/fleet-transport.api';
import { useFleetComplianceDashboard } from '../../hooks/use-fleet-compliance-dashboard';
import { FleetPicker, WINDOW_DAY_OPTIONS } from '../fleet-shared';
import {
  COMPLIANCE_ALERT_COLUMNS,
  COMPLIANCE_STATUS_OPTIONS,
} from './compliance-dashboard-columns';

const alertId = (row: FleetComplianceDashboardAlert) => row.id;
const LIMIT = [50, 100, 200, 300, 500].map((value) => ({
  value: String(value),
  label: `Up to ${value} rows`,
}));

/** Compliance & risk: vehicle and driver expiries by branch and status, incidents and manual jobs. */
export function FleetComplianceDashboardPage() {
  const dashboard = useFleetComplianceDashboard();
  const { filters, query } = dashboard;
  const summary = query.data?.summary;

  return (
    <ListPage
      title="Compliance & risk dashboard"
      description="Vehicle and driver documents that are expired or due, with open incidents."
      error={query.error}
      onRetry={query.refetch}
      actions={
        <>
          <Button variant="outline" onClick={dashboard.exportCsv} disabled={!dashboard.canExport}>
            Export CSV
          </Button>
          <Button
            variant="outline"
            onClick={dashboard.onRunLifecycleJob}
            disabled={dashboard.runningLifecycleJob}
          >
            Run lifecycle automation hook
          </Button>
          <Button onClick={dashboard.onRunAlertJob} disabled={dashboard.runningAlertJob}>
            Run daily alert hook
          </Button>
        </>
      }
      aboveTable={
        <SummaryStrip
          items={[
            { label: 'Total', value: summary?.total ?? 0 },
            { label: 'Expired', value: summary?.expired ?? 0, tone: 'danger' },
            { label: 'Due in 7 days', value: summary?.dueIn7Days ?? 0, tone: 'warning' },
            { label: 'Due in 30 days', value: summary?.dueIn30Days ?? 0 },
            { label: 'Due in 60 days', value: summary?.dueIn60Days ?? 0 },
            { label: 'Vehicle alerts', value: summary?.vehicleAlerts ?? 0 },
            { label: 'Driver alerts', value: summary?.driverAlerts ?? 0 },
            { label: 'Open incidents', value: summary?.openIncidents ?? 0 },
            {
              label: 'Critical open incidents',
              value: summary?.criticalOpenIncidents ?? 0,
              tone: 'danger',
            },
            { label: 'Open violations', value: summary?.openViolations ?? 0 },
            { label: 'Open accidents', value: summary?.openAccidents ?? 0 },
            { label: 'Revoked policies', value: summary?.revokedPolicies ?? 0 },
          ]}
        />
      }
    >
      <ClientDataTable
        label="Compliance alerts"
        tableId="fleet-compliance-dashboard-alerts"
        columns={COMPLIANCE_ALERT_COLUMNS}
        getRowId={alertId}
        rows={query.data?.data}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        emptyTitle="No compliance alerts for this filter"
        toolbar={
          <FilterBar>
            <FilterSelect
              label="Branch"
              allLabel="All branches"
              value={filters.branchId}
              onChange={filters.setBranchId}
              options={dashboard.branchOptions}
            />
            <FilterSelect
              label="Status"
              allLabel="All statuses"
              value={filters.status}
              onChange={filters.setStatus}
              options={COMPLIANCE_STATUS_OPTIONS}
            />
            <FleetPicker
              label="Horizon"
              placeholder="Horizon days"
              className="w-36"
              value={filters.horizonDays}
              onChange={filters.setHorizonDays}
              options={WINDOW_DAY_OPTIONS}
            />
            <FleetPicker
              label="Limit"
              placeholder="Limit"
              className="w-44"
              value={filters.limit}
              onChange={filters.setLimit}
              options={LIMIT}
            />
          </FilterBar>
        }
      />
    </ListPage>
  );
}
