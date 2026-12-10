import { Input } from '@/components/ui/input';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage, SummaryStrip } from '@/shared/layout';
import type { FleetFuelAnalyticsRow } from '../../api/fleet-transport.api';
import { useFleetFuelAnalytics } from '../../hooks/use-fleet-fuel-analytics';
import { fmtNumber } from '../../utils/fleet-format';
import { FleetPicker } from '../fleet-shared';
import { FUEL_ANALYTICS_COLUMNS } from './fuel-analytics-columns';

const tripId = (row: FleetFuelAnalyticsRow) => row.tripId;
const LIMIT = [50, 100, 200, 300].map((value) => ({
  value: String(value),
  label: `Up to ${value} trips`,
}));

/** Trip-level fuel use against expected consumption, with anomaly flags. */
export function FleetFuelAnalyticsPage() {
  const { filters, active, reset, vehicleOptions, query } = useFleetFuelAnalytics();
  const summary = query.data?.summary;

  return (
    <ListPage
      title="Fuel analytics"
      description="Completed trips: expected and actual litres, cost per km and anomalies."
      error={query.error}
      onRetry={query.refetch}
      aboveTable={
        <SummaryStrip
          items={[
            { label: 'Trips analyzed', value: summary?.tripsAnalyzed ?? 0 },
            { label: 'Anomalies', value: summary?.anomalyCount ?? 0, tone: 'danger' },
            { label: 'Expected liters', value: fmtNumber(summary?.totalExpectedLiters ?? 0) },
            { label: 'Actual liters', value: fmtNumber(summary?.totalActualLiters ?? 0) },
            { label: 'Variance liters', value: fmtNumber(summary?.totalVarianceLiters ?? 0) },
            { label: 'Fuel cost', value: (summary?.totalFuelCostPsw ?? 0).toLocaleString() },
            { label: 'Avg cost/km', value: fmtNumber(summary?.averageCostPerKm) },
          ]}
        />
      }
    >
      <ClientDataTable
        label="Trip-level analysis"
        tableId="fleet-fuel-analytics"
        columns={FUEL_ANALYTICS_COLUMNS}
        getRowId={tripId}
        rows={query.data?.data}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        emptyTitle="No completed trips for selected filter"
        toolbar={
          <FilterBar active={active} onReset={reset}>
            <FilterSelect
              label="Vehicle"
              allLabel="All vehicles"
              value={filters.vehicleId}
              onChange={filters.setVehicleId}
              options={vehicleOptions}
            />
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
            <FleetPicker
              label="Limit"
              placeholder="Limit"
              className="w-40"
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
