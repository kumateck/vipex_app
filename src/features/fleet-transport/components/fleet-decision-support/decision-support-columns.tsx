import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { useGetFleetDecisionSupportOverviewQuery } from '../../api/fleet-transport.api';
import { fmtNumber } from '../../utils/fleet-format';

type Overview = NonNullable<ReturnType<typeof useGetFleetDecisionSupportOverviewQuery>['data']>;
export type RouteRow = Overview['profitabilityByRoute'][number];
export type BranchRow = Overview['profitabilityByBranch'][number];
export type DriverRow = Overview['driverScorecards'][number];
export type CustomerRow = Overview['profitabilityByCustomer'][number];
export type MonthRow = Overview['monthlyTrends'][number];

interface Volume {
  trips: number;
  totalDistanceKm: number;
  totalParcelCount: number;
}
interface Cost {
  costPerKm: number;
  costPerTrip: number;
  costPerParcel: number;
}

const volumeColumn = <T extends Volume>(): VxColumnDef<T> => ({
  id: 'volume',
  accessorKey: 'trips',
  header: 'Volume',
  cell: ({ row }) => (
    <StackedCell
      lines={[
        { label: 'Trips', value: row.original.trips, strong: true },
        { label: 'Distance', value: `${fmtNumber(row.original.totalDistanceKm)} km` },
        { label: 'Parcels', value: row.original.totalParcelCount },
      ]}
    />
  ),
});

const costColumn = <T extends Cost>(): VxColumnDef<T> => ({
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
});

export const ROUTE_COLUMNS: VxColumnDef<RouteRow>[] = [
  {
    id: 'route',
    accessorFn: (row) => row.routePlanName ?? 'Unassigned Route',
    header: 'Route',
    enableHiding: false,
  },
  volumeColumn<RouteRow>(),
  costColumn<RouteRow>(),
];

export const BRANCH_COLUMNS: VxColumnDef<BranchRow>[] = [
  {
    id: 'branch',
    accessorFn: (row) => row.branchName ?? 'Unassigned Branch',
    header: 'Branch',
    enableHiding: false,
  },
  volumeColumn<BranchRow>(),
  costColumn<BranchRow>(),
];

export const DRIVER_COLUMNS: VxColumnDef<DriverRow>[] = [
  {
    id: 'driver',
    accessorFn: (row) => row.driverEmployeeName ?? row.driverEmployeeId,
    header: 'Driver',
    enableHiding: false,
  },
  { id: 'trips', accessorKey: 'trips', header: 'Trips' },
  {
    id: 'score',
    accessorKey: 'onTimePct',
    header: 'Score',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'On-time %', value: fmtNumber(row.original.onTimePct), strong: true },
          { label: 'Anomalies', value: row.original.anomalyCount },
          { label: 'Avg variance %', value: fmtNumber(row.original.averageVariancePct) },
        ]}
      />
    ),
  },
];

export const CUSTOMER_COLUMNS: VxColumnDef<CustomerRow>[] = [
  {
    id: 'customer',
    accessorFn: (row) => row.senderName ?? row.senderId,
    header: 'Customer',
    enableHiding: false,
  },
  {
    id: 'volume',
    accessorKey: 'trips',
    header: 'Volume',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Trips', value: row.original.trips },
          { label: 'Parcels', value: row.original.totalParcelCount },
        ]}
      />
    ),
  },
  {
    id: 'margin',
    accessorKey: 'marginPsw',
    header: 'Margin',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Margin', value: fmtNumber(row.original.marginPsw), strong: true },
          { label: 'Revenue', value: fmtNumber(row.original.totalRevenuePsw) },
          { label: 'Fuel cost', value: fmtNumber(row.original.totalFuelCostPsw) },
          { label: 'Revenue/parcel', value: fmtNumber(row.original.revenuePerParcel) },
        ]}
      />
    ),
  },
];

export const MONTH_COLUMNS: VxColumnDef<MonthRow>[] = [
  { id: 'month', accessorKey: 'month', header: 'Month', enableHiding: false },
  volumeColumn<MonthRow>(),
  {
    id: 'money',
    accessorKey: 'totalFuelCostPsw',
    header: 'Money',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Fuel cost', value: fmtNumber(row.original.totalFuelCostPsw) },
          { label: 'Revenue', value: fmtNumber(row.original.totalRevenuePsw) },
          { label: 'Cost/trip', value: fmtNumber(row.original.costPerTrip) },
          { label: 'Cost/parcel', value: fmtNumber(row.original.costPerParcel) },
        ]}
      />
    ),
  },
];
