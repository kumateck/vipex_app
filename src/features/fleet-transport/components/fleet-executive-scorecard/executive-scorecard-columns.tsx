import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { useGetFleetExecutiveScorecardQuery } from '../../api/fleet-transport.api';
import { fmtNumber } from '../../utils/fleet-format';

type Scorecard = NonNullable<ReturnType<typeof useGetFleetExecutiveScorecardQuery>['data']>;
export type KpiRow = Scorecard['kpis'][number];
export type DriverRiskRow = Scorecard['topDriverRisks'][number];
export type RouteRiskRow = Scorecard['topRouteCostRisks'][number];

export const KPI_COLUMNS: VxColumnDef<KpiRow>[] = [
  { id: 'label', accessorKey: 'label', header: 'KPI', enableHiding: false },
  {
    id: 'values',
    accessorKey: 'actual',
    header: 'Values',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Actual', value: fmtNumber(row.original.actual), strong: true },
          { label: 'Target', value: fmtNumber(row.original.target) },
          {
            label: 'Direction',
            value:
              row.original.direction === 'higher_is_better'
                ? 'Higher is better'
                : 'Lower is better',
          },
        ]}
      />
    ),
  },
  {
    id: 'status',
    accessorKey: 'meetsTarget',
    header: 'Status',
    cell: ({ row }) => (
      <StatusBadge tone={row.original.meetsTarget ? 'success' : 'warning'}>
        {row.original.meetsTarget ? 'On target' : 'Off target'}
      </StatusBadge>
    ),
  },
];

export const DRIVER_RISK_COLUMNS: VxColumnDef<DriverRiskRow>[] = [
  {
    id: 'driver',
    accessorFn: (row) => row.driverEmployeeName ?? row.driverEmployeeId,
    header: 'Driver',
    enableHiding: false,
  },
  { id: 'trips', accessorKey: 'trips', header: 'Trips' },
  {
    id: 'risk',
    accessorKey: 'anomalyCount',
    header: 'Risk',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Anomalies', value: row.original.anomalyCount, strong: true },
          { label: 'Avg variance %', value: fmtNumber(row.original.averageVariancePct) },
          { label: 'On-time %', value: fmtNumber(row.original.onTimePct) },
        ]}
      />
    ),
  },
];

export const ROUTE_RISK_COLUMNS: VxColumnDef<RouteRiskRow>[] = [
  {
    id: 'route',
    accessorFn: (row) => row.routePlanName ?? 'Unassigned Route',
    header: 'Route',
    enableHiding: false,
  },
  { id: 'trips', accessorKey: 'trips', header: 'Trips' },
  {
    id: 'cost',
    accessorKey: 'costPerKm',
    header: 'Cost',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Per km', value: fmtNumber(row.original.costPerKm), strong: true },
          { label: 'Per trip', value: fmtNumber(row.original.costPerTrip) },
          { label: 'Per parcel', value: fmtNumber(row.original.costPerParcel) },
        ]}
      />
    ),
  },
];
