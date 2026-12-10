import { Button } from '@/components/ui/button';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage, SummaryStrip } from '@/shared/layout';
import { useFleetDecisionSupport } from '../../hooks/use-fleet-decision-support';
import { fmtNumber } from '../../utils/fleet-format';
import {
  BRANCH_COLUMNS,
  CUSTOMER_COLUMNS,
  DRIVER_COLUMNS,
  MONTH_COLUMNS,
  ROUTE_COLUMNS,
  type BranchRow,
  type CustomerRow,
  type DriverRow,
  type MonthRow,
  type RouteRow,
} from './decision-support-columns';
import { FleetAnomalyBriefPanel } from './fleet-anomaly-brief-panel';

const routeId = (row: RouteRow) => row.routePlanId ?? 'unassigned';
const branchId = (row: BranchRow) => row.branchId ?? 'unassigned';
const driverId = (row: DriverRow) => row.driverEmployeeId;
const customerId = (row: CustomerRow) => row.senderId;
const monthId = (row: MonthRow) => row.month;

/** Decision support: utilization, on-time, profitability by route/branch/customer, trends. */
export function FleetDecisionSupportPage() {
  const ds = useFleetDecisionSupport();
  const { filters, query } = ds;
  const data = query.data;
  const loading = query.isLoading;

  return (
    <ListPage
      title="Decision support"
      description="Utilization, on-time performance and profitability for the selected period."
      error={query.error}
      onRetry={query.refetch}
      actions={
        <Button onClick={ds.onRunSnapshot} disabled={ds.runningSnapshot}>
          Run analytics snapshot
        </Button>
      }
      aboveTable={
        <div className="space-y-3">
          <FilterBar>
            <DateTimePicker
              value={filters.dateFrom}
              onChange={filters.setDateFrom}
              placeholder="From"
            />
            <DateTimePicker value={filters.dateTo} onChange={filters.setDateTo} placeholder="To" />
            <Input
              aria-label="Anomaly threshold %"
              placeholder="Anomaly threshold %"
              className="w-36"
              type="number"
              min={0}
              value={filters.thresholdPct}
              onChange={(event) => filters.setThresholdPct(event.target.value)}
            />
            <Input
              aria-label="Default expected KM/L"
              placeholder="Default expected KM/L"
              className="w-40"
              type="number"
              min={0.1}
              step="0.1"
              value={filters.baselineKmPerLiter}
              onChange={(event) => filters.setBaselineKmPerLiter(event.target.value)}
            />
          </FilterBar>
          <SummaryStrip
            items={[
              { label: 'Planned trips', value: data?.utilization.plannedTrips ?? 0 },
              { label: 'In-progress trips', value: data?.utilization.inProgressTrips ?? 0 },
              { label: 'Completed trips', value: data?.utilization.completedTrips ?? 0 },
              { label: 'On-time trips', value: data?.onTimePerformance.onTimeTrips ?? 0 },
              {
                label: 'On-time %',
                value: `${fmtNumber(data?.onTimePerformance.onTimePct ?? 0)}%`,
              },
            ]}
          />
        </div>
      }
    >
      <Tabs defaultValue="routes">
        <TabsList>
          <TabsTrigger value="routes">Profitability by route</TabsTrigger>
          <TabsTrigger value="drivers">Driver scorecards</TabsTrigger>
          <TabsTrigger value="branches">Profitability by branch</TabsTrigger>
          <TabsTrigger value="customers">Profitability by customer</TabsTrigger>
          <TabsTrigger value="monthly">Monthly trends</TabsTrigger>
        </TabsList>
        <TabsContent value="routes">
          <ClientDataTable
            label="Profitability by route"
            tableId="fleet-decision-routes"
            columns={ROUTE_COLUMNS}
            getRowId={routeId}
            rows={data?.profitabilityByRoute}
            loading={loading}
            emptyTitle="No route profitability records in selected window"
          />
        </TabsContent>
        <TabsContent value="drivers">
          <ClientDataTable
            label="Driver scorecards"
            tableId="fleet-decision-drivers"
            columns={DRIVER_COLUMNS}
            getRowId={driverId}
            rows={data?.driverScorecards}
            loading={loading}
            emptyTitle="No driver scorecard data in selected window"
          />
        </TabsContent>
        <TabsContent value="branches">
          <ClientDataTable
            label="Profitability by branch"
            tableId="fleet-decision-branches"
            columns={BRANCH_COLUMNS}
            getRowId={branchId}
            rows={data?.profitabilityByBranch}
            loading={loading}
            emptyTitle="No branch profitability data in selected window"
          />
        </TabsContent>
        <TabsContent value="customers">
          <ClientDataTable
            label="Profitability by customer"
            tableId="fleet-decision-customers"
            columns={CUSTOMER_COLUMNS}
            getRowId={customerId}
            rows={data?.profitabilityByCustomer}
            loading={loading}
            emptyTitle="No customer profitability data in selected window"
          />
        </TabsContent>
        <TabsContent value="monthly">
          <ClientDataTable
            label="Monthly trends"
            tableId="fleet-decision-monthly"
            columns={MONTH_COLUMNS}
            getRowId={monthId}
            rows={data?.monthlyTrends}
            loading={loading}
            emptyTitle="No monthly trend data in selected window"
          />
        </TabsContent>
      </Tabs>
      <FleetAnomalyBriefPanel from={ds.briefFrom} to={ds.briefTo} />
    </ListPage>
  );
}
