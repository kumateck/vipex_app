import { Button } from '@/components/ui/button';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage, SummaryStrip } from '@/shared/layout';
import { useFleetFuelFraudSignals } from '../../hooks/use-fleet-fuel-fraud-signals';
import { FleetPicker } from '../fleet-shared';
import { FUEL_FRAUD_COLUMNS, type FraudRow } from './fuel-fraud-columns';

const tripId = (row: FraudRow) => row.tripId;
const FUEL_TYPES = ['Petrol', 'Diesel', 'Electric', 'Hybrid', 'Gas', 'Other'].map((label, i) => ({
  value: String(i),
  label,
}));
const LIMIT = [50, 100, 200, 300, 500].map((value) => ({
  value: String(value),
  label: `Up to ${value} trips`,
}));

/** Trips flagged by fuel fraud rules (variance, cost per km, rapid refuels). */
export function FleetFuelFraudSignalsPage() {
  const { filters, active, reset, options, query, exportCsv, canExport } =
    useFleetFuelFraudSignals();
  const summary = query.data?.summary;

  return (
    <ListPage
      title="Fuel fraud signals"
      description="Trips with high fuel variance, high cost per km or rapid refuels."
      error={query.error}
      onRetry={query.refetch}
      actions={
        <Button variant="outline" onClick={exportCsv} disabled={!canExport}>
          Export CSV
        </Button>
      }
      aboveTable={
        <SummaryStrip
          items={[
            { label: 'Trips analyzed', value: summary?.tripsAnalyzed ?? 0 },
            { label: 'Flagged trips', value: summary?.flaggedTrips ?? 0 },
            { label: 'High risk', value: summary?.highRiskTrips ?? 0, tone: 'danger' },
            { label: 'Medium risk', value: summary?.mediumRiskTrips ?? 0, tone: 'warning' },
            { label: 'Low risk', value: summary?.lowRiskTrips ?? 0 },
          ]}
        />
      }
    >
      <ClientDataTable
        label="Flagged trips"
        tableId="fleet-fuel-fraud-signals"
        columns={FUEL_FRAUD_COLUMNS}
        getRowId={tripId}
        rows={query.data?.data}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        emptyTitle="No records in selected window"
        toolbar={
          <FilterBar active={active} onReset={reset}>
            <FilterSelect
              label="Branch"
              allLabel="All branches"
              value={filters.branchId}
              onChange={filters.setBranchId}
              options={options.branches}
            />
            <FilterSelect
              label="Vehicle"
              allLabel="All vehicles"
              value={filters.vehicleId}
              onChange={filters.setVehicleId}
              options={options.vehicles}
            />
            <FilterSelect
              label="Fuel type"
              allLabel="All fuel types"
              value={filters.fuelType}
              onChange={filters.setFuelType}
              options={FUEL_TYPES}
            />
            <DateTimePicker
              value={filters.dateFrom}
              onChange={filters.setDateFrom}
              placeholder="From"
            />
            <DateTimePicker value={filters.dateTo} onChange={filters.setDateTo} placeholder="To" />
            <Input
              aria-label="High cost/km threshold"
              placeholder="High cost/km threshold"
              className="w-44"
              type="number"
              min={0}
              value={filters.costThreshold}
              onChange={(event) => filters.setCostThreshold(event.target.value)}
            />
            <Input
              aria-label="Rapid refuel window hours"
              placeholder="Rapid refuel window hours"
              className="w-48"
              type="number"
              min={1}
              max={72}
              value={filters.refuelHours}
              onChange={(event) => filters.setRefuelHours(event.target.value)}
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
