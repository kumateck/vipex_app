import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage, SummaryStrip } from '@/shared/layout';
import { useFleetReliabilityTrends } from '../../hooks/use-fleet-reliability-trends';
import { fmtNumber } from '../../utils/fleet-format';
import { FleetPicker } from '../fleet-shared';
import {
  FORECAST_COLUMNS,
  trendColumns,
  type ForecastRow,
  type TrendRow,
} from './reliability-trend-columns';

const WINDOW_OPTIONS = [7, 14, 30, 60, 90, 180, 365].map((value) => ({
  value: String(value),
  label: `${value} days`,
}));
const rowId = (row: TrendRow) => row.rowId;
const forecastId = (row: ForecastRow) => row.month;
const TABS = [
  {
    value: 'monthly',
    label: 'Monthly trends',
    header: 'Month',
    empty: 'No monthly trend rows in this window',
  },
  {
    value: 'vehicles',
    label: 'By vehicle',
    header: 'Vehicle',
    empty: 'No vehicle-level trend rows in this window',
  },
  {
    value: 'branches',
    label: 'By branch',
    header: 'Branch',
    empty: 'No branch trend rows in this window',
  },
  {
    value: 'classes',
    label: 'By vehicle class',
    header: 'Vehicle class',
    empty: 'No vehicle-class trend rows in this window',
  },
] as const;
const COLUMNS = Object.fromEntries(TABS.map((tab) => [tab.value, trendColumns(tab.header)]));

/** Failure and downtime trends by month, vehicle, branch and class, plus a 3-month forecast. */
export function FleetMaintenanceReliabilityTrendsPage() {
  const { windowDays, setWindowDays, query, breakdowns } = useFleetReliabilityTrends();
  const summary = query.data?.summary;

  return (
    <ListPage
      title="Reliability trends"
      description="Failures, downtime, MTBF and MTTR over the selected window."
      back={{ to: '/fleet-transport/maintenance', label: 'Maintenance' }}
      error={query.error}
      onRetry={query.refetch}
      aboveTable={
        <div className="space-y-3">
          <FilterBar>
            <FleetPicker
              label="Window"
              placeholder="Window days"
              className="w-40"
              value={windowDays}
              onChange={setWindowDays}
              options={WINDOW_OPTIONS}
            />
          </FilterBar>
          <SummaryStrip
            items={[
              { label: 'Window days', value: summary?.windowDays ?? 0 },
              { label: 'Total failures', value: summary?.totalFailures ?? 0 },
              {
                label: 'Total downtime minutes',
                value: fmtNumber(summary?.totalDowntimeMinutes),
              },
            ]}
          />
        </div>
      }
    >
      <Tabs defaultValue="monthly">
        <TabsList>
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
          <TabsTrigger value="forecast">Three-month forecast</TabsTrigger>
        </TabsList>
        {TABS.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            <ClientDataTable
              label={tab.label}
              tableId={`fleet-reliability-${tab.value}`}
              columns={COLUMNS[tab.value]!}
              getRowId={rowId}
              rows={breakdowns[tab.value]}
              loading={query.isLoading}
              emptyTitle={tab.empty}
            />
          </TabsContent>
        ))}
        <TabsContent value="forecast">
          <ClientDataTable
            label="Three-month forecast"
            tableId="fleet-reliability-forecast"
            columns={FORECAST_COLUMNS}
            getRowId={forecastId}
            rows={query.data?.forecast}
            loading={query.isLoading}
            emptyTitle="No forecast generated yet"
          />
        </TabsContent>
      </Tabs>
    </ListPage>
  );
}
