import { Button } from '@/components/ui/button';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage, SectionTabs, SummaryStrip } from '@/shared/layout';
import { useFleetUnitEconomics } from '../../hooks/use-fleet-unit-economics';
import {
  BRANCH_CUT_COLUMNS,
  CUSTOMER_CUT_COLUMNS,
  ROUTE_CUT_COLUMNS,
  type BranchCut,
  type CustomerCut,
  type RouteCut,
} from './unit-economics-columns';

const routeId = (row: RouteCut) => row.routePlanId ?? 'unassigned';
const branchId = (row: BranchCut) => row.branchId ?? 'unassigned';
const customerId = (row: CustomerCut) => row.senderId;

/** Unit economics: cost per km/trip/parcel by route and branch, and lowest-margin customers. */
export function FleetUnitEconomicsPage() {
  const { filters, query, exportCsv, canExport } = useFleetUnitEconomics();
  const data = query.data;
  const cuts = data?.benchmarkCuts;

  return (
    <ListPage
      title="Unit economics"
      description="Fuel cost per km, trip and parcel by route and branch, and customer margins."
      error={query.error}
      onRetry={query.refetch}
      actions={
        <Button variant="outline" onClick={exportCsv} disabled={!canExport}>
          Export CSV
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
              { label: 'Routes', value: data?.summary.routeCount ?? 0 },
              { label: 'Branches', value: data?.summary.branchCount ?? 0 },
              { label: 'Customers', value: data?.summary.customerCount ?? 0 },
              { label: 'Trend months', value: data?.summary.trendMonths ?? 0 },
            ]}
          />
        </div>
      }
    >
      <SectionTabs
        label="Unit economics sections"
        tabs={[
          {
            value: 'top-route-cost-per-km',
            label: 'Top route cost per km',
            content: (
              <ClientDataTable
                label="Top route cost per km"
                tableId="fleet-unit-economics-routes"
                columns={ROUTE_CUT_COLUMNS}
                getRowId={routeId}
                rows={cuts?.topRouteCostPerKm}
                loading={query.isLoading}
                refreshing={query.isFetching && !query.isLoading}
                emptyTitle="No route economics records in selected window"
              />
            ),
          },
          {
            value: 'top-branch-cost-per-parcel',
            label: 'Top branch cost per parcel',
            content: (
              <ClientDataTable
                label="Top branch cost per parcel"
                tableId="fleet-unit-economics-branches"
                columns={BRANCH_CUT_COLUMNS}
                getRowId={branchId}
                rows={cuts?.topBranchCostPerParcel}
                loading={query.isLoading}
                emptyTitle="No branch economics records in selected window"
              />
            ),
          },
          {
            value: 'lowest-margin-customers',
            label: 'Lowest margin customers',
            content: (
              <ClientDataTable
                label="Lowest margin customers"
                tableId="fleet-unit-economics-customers"
                columns={CUSTOMER_CUT_COLUMNS}
                getRowId={customerId}
                rows={cuts?.lowestMarginCustomers}
                loading={query.isLoading}
                emptyTitle="No customer economics records in selected window"
              />
            ),
          },
        ]}
      />
    </ListPage>
  );
}
