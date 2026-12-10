import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import { ListPage, SummaryStrip } from '@/shared/layout';
import {
  useGetFleetMaintenanceDashboardQuery,
  type FleetMaintenanceDashboard,
} from '../../api/fleet-transport.api';
import { FleetTableHeading } from '../fleet-shared';

type ReliabilityRow = FleetMaintenanceDashboard['reliability'][number];

const CREATE = [
  ['/fleet-transport/maintenance/plans/new', 'Create preventive plan'],
  ['/fleet-transport/maintenance/work-orders/new', 'Create work order'],
  ['/fleet-transport/maintenance/downtime/new', 'Start downtime'],
  ['/fleet-transport/maintenance/parts/new', 'Create part'],
  ['/fleet-transport/maintenance/parts/movements/new', 'Post stock movement'],
] as const;

const PAGES = [
  ['/fleet-transport/maintenance/work-orders', 'Work orders list'],
  ['/fleet-transport/maintenance/downtime', 'Downtime events'],
  ['/fleet-transport/maintenance/parts/movements', 'Stock movement history'],
  ['/fleet-transport/maintenance/procurement-linkage', 'Procurement linkage'],
  ['/fleet-transport/maintenance/work-orders/part-movements', 'Work order part movements'],
  ['/fleet-transport/maintenance/downtime/workflows', 'Downtime RCA workflows'],
  ['/fleet-transport/maintenance/reliability/trends', 'Reliability trends'],
  ['/fleet-transport/maintenance/kpis', 'KPI dashboard'],
  ['/fleet-transport/maintenance/procurement/traceability', 'Procurement traceability'],
  ['/fleet-transport/maintenance/procurement/reorder', 'Run reorder job'],
] as const;

const two = (value: number | null) => (typeof value === 'number' ? value.toFixed(2) : '-');
const rowId = (row: ReliabilityRow) => row.vehicleId;

const COLUMNS: VxColumnDef<ReliabilityRow>[] = [
  {
    id: 'vehicle',
    accessorFn: (row) => row.vehiclePlateNumber ?? row.vehicleId,
    header: 'Vehicle',
    enableHiding: false,
  },
  { id: 'failures', accessorKey: 'failureCount', header: 'Failures' },
  {
    id: 'reliability',
    accessorKey: 'mtbfHours',
    header: 'Reliability',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'MTBF (h)', value: two(row.original.mtbfHours) },
          { label: 'MTTR (min)', value: two(row.original.mttrMinutes) },
          { label: 'Downtime (min)', value: two(row.original.totalDowntimeMinutes) },
        ]}
      />
    ),
  },
];

/** Maintenance hub: shortcuts, 14-day plan/work-order counts and per-vehicle MTBF/MTTR. */
export function FleetMaintenancePage() {
  const query = useGetFleetMaintenanceDashboardQuery({ horizonDays: 14 });
  const summary = query.data?.summary;

  return (
    <ListPage
      title="Maintenance & reliability"
      description="Preventive plans, work orders, downtime, parts and reliability for the fleet."
      error={query.error}
      onRetry={query.refetch}
      actions={CREATE.map(([to, label]) => (
        <Button key={to} asChild size="sm">
          <Link to={to}>{label}</Link>
        </Button>
      ))}
      aboveTable={
        <div className="space-y-3">
          <nav aria-label="Maintenance pages" className="flex flex-wrap gap-2">
            {PAGES.map(([to, label]) => (
              <Button key={to} asChild size="sm" variant="outline">
                <Link to={to}>{label}</Link>
              </Button>
            ))}
          </nav>
          <SummaryStrip
            items={[
              { label: 'Overdue plans', value: summary?.overduePlans ?? 0, tone: 'danger' },
              { label: 'Due soon', value: summary?.dueSoonPlans ?? 0, tone: 'warning' },
              { label: 'Open work orders', value: summary?.openWorkOrders ?? 0 },
              { label: 'Active downtime', value: summary?.activeDowntime ?? 0 },
            ]}
          />
        </div>
      }
    >
      <ClientDataTable
        label="Reliability (MTBF/MTTR)"
        toolbar={<FleetTableHeading title="Reliability (MTBF/MTTR)" />}
        tableId="fleet-maintenance-reliability"
        columns={COLUMNS}
        getRowId={rowId}
        rows={query.data?.reliability}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        emptyTitle="No reliability data yet"
      />
    </ListPage>
  );
}
