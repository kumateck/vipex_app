import { useState } from 'react';
import { ClientDataTable, type VxColumnDef } from '@/shared/datatable';
import { FilterBar, ListPage, SummaryStrip } from '@/shared/layout';
import { useGetFleetMaintenanceKpiDashboardQuery } from '../../api/fleet-transport.api';
import { FleetPicker, FleetTableHeading, WINDOW_DAY_OPTIONS } from '../fleet-shared';

interface ReasonRow {
  reason: string;
  count: number;
}

const SLA_OPTIONS = [24, 48, 72, 96, 168, 336, 720].map((value) => ({
  value: String(value),
  label: `${value} hours SLA`,
}));
const reasonId = (row: ReasonRow) => row.reason;
const COLUMNS: VxColumnDef<ReasonRow>[] = [
  { id: 'reason', accessorKey: 'reason', header: 'Reason', enableHiding: false },
  { id: 'count', accessorKey: 'count', header: 'Count' },
];

function fmt(value: number | null | undefined, digits = 2) {
  if (typeof value !== 'number') return '-';
  return value.toLocaleString(undefined, { maximumFractionDigits: digits });
}

/** Maintenance KPIs for a window and SLA: summary, backlog aging and top downtime reasons. */
export function FleetMaintenanceKpiDashboardPage() {
  const [windowDays, setWindowDays] = useState('30');
  const [slaHours, setSlaHours] = useState('48');
  const query = useGetFleetMaintenanceKpiDashboardQuery({
    windowDays: Number(windowDays),
    slaHours: Number(slaHours),
  });
  const summary = query.data?.summary;
  const aging = query.data?.backlogAging;

  return (
    <ListPage
      title="Maintenance KPI dashboard"
      description="Work order volume, preventive compliance, SLA breaches, repair times and downtime."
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
              options={WINDOW_DAY_OPTIONS}
            />
            <FleetPicker
              label="SLA hours"
              placeholder="SLA hours"
              className="w-44"
              value={slaHours}
              onChange={setSlaHours}
              options={SLA_OPTIONS}
            />
          </FilterBar>
          <SummaryStrip
            items={[
              { label: 'Window days', value: summary?.windowDays ?? 0 },
              { label: 'Total work orders', value: summary?.totalWorkOrders ?? 0 },
              { label: 'Open backlog', value: summary?.openBacklog ?? 0 },
              { label: 'Due plans', value: summary?.duePlans ?? 0 },
              {
                label: 'Preventive compliance',
                value: `${fmt(summary?.preventiveCompliancePct)}%`,
                hint: `${summary?.preventiveCompleted ?? 0} completed`,
              },
              {
                label: 'SLA breaches',
                value: summary?.slaBreachCount ?? 0,
                hint: `${fmt(summary?.slaBreachPct)}%`,
                tone: summary?.slaBreachCount ? 'danger' : undefined,
              },
              {
                label: 'Mean time to schedule',
                value: `${fmt(summary?.meanTimeToScheduleHours)} h`,
              },
              { label: 'Mean time to repair', value: `${fmt(summary?.meanTimeToRepairHours)} h` },
              { label: 'Active downtime', value: summary?.activeDowntime ?? 0 },
              { label: 'Average downtime', value: `${fmt(summary?.averageDowntimeMinutes)} min` },
            ]}
          />
          <SummaryStrip
            items={[
              { label: 'Backlog 0-2 days', value: aging?.d0to2 ?? 0 },
              { label: 'Backlog 3-7 days', value: aging?.d3to7 ?? 0 },
              { label: 'Backlog 8-14 days', value: aging?.d8to14 ?? 0 },
              { label: 'Backlog 15+ days', value: aging?.d15plus ?? 0, tone: 'warning' },
            ]}
          />
        </div>
      }
    >
      <ClientDataTable
        label="Top downtime reasons"
        toolbar={<FleetTableHeading title="Top downtime reasons" />}
        tableId="fleet-maintenance-kpi-reasons"
        columns={COLUMNS}
        getRowId={reasonId}
        rows={query.data?.topReasons}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        emptyTitle="No reason trends available in this window"
      />
    </ListPage>
  );
}
