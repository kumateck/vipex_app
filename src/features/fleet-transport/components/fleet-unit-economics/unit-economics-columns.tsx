import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { FleetUnitEconomicsResponse } from '../../api/fleet-transport.api';
import { fmtNumber } from '../../utils/fleet-format';

type Cuts = FleetUnitEconomicsResponse['benchmarkCuts'];
export type RouteCut = Cuts['topRouteCostPerKm'][number];
export type BranchCut = Cuts['topBranchCostPerParcel'][number];
export type CustomerCut = Cuts['lowestMarginCustomers'][number];

const costCell = (row: { costPerKm: number; costPerTrip: number; costPerParcel: number }) => (
  <StackedCell
    lines={[
      { label: 'Per km', value: fmtNumber(row.costPerKm), strong: true },
      { label: 'Per trip', value: fmtNumber(row.costPerTrip) },
      { label: 'Per parcel', value: fmtNumber(row.costPerParcel) },
    ]}
  />
);

export const ROUTE_CUT_COLUMNS: VxColumnDef<RouteCut>[] = [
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
    cell: ({ row }) => costCell(row.original),
  },
];

export const BRANCH_CUT_COLUMNS: VxColumnDef<BranchCut>[] = [
  {
    id: 'branch',
    accessorFn: (row) => row.branchName ?? 'Unassigned Branch',
    header: 'Branch',
    enableHiding: false,
  },
  { id: 'trips', accessorKey: 'trips', header: 'Trips' },
  {
    id: 'cost',
    accessorKey: 'costPerParcel',
    header: 'Cost',
    cell: ({ row }) => costCell(row.original),
  },
];

export const CUSTOMER_CUT_COLUMNS: VxColumnDef<CustomerCut>[] = [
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
    id: 'money',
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
