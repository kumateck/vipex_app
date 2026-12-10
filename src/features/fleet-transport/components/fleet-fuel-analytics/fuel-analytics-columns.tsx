import { StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { FleetFuelAnalyticsRow } from '../../api/fleet-transport.api';
import { fmtNumber } from '../../utils/fleet-format';

export const FUEL_ANALYTICS_COLUMNS: VxColumnDef<FleetFuelAnalyticsRow>[] = [
  {
    id: 'trip',
    accessorKey: 'tripNo',
    header: 'Trip',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Trip no.', value: row.original.tripNo, strong: true },
          { label: 'Vehicle', value: row.original.vehiclePlateNumber ?? row.original.vehicleId },
          { label: 'Distance', value: `${fmtNumber(row.original.distanceKm)} km` },
        ]}
      />
    ),
  },
  {
    id: 'fuel',
    accessorKey: 'varianceLiters',
    header: 'Fuel',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Expected', value: `${fmtNumber(row.original.expectedLiters)} L` },
          { label: 'Actual', value: `${fmtNumber(row.original.actualLiters)} L`, strong: true },
          {
            label: 'Variance',
            value: `${fmtNumber(row.original.varianceLiters)} L (${fmtNumber(row.original.variancePct)}%)`,
          },
        ]}
      />
    ),
  },
  {
    id: 'cost',
    accessorKey: 'fuelCostPsw',
    header: 'Cost',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Fuel', value: row.original.fuelCostPsw.toLocaleString(), strong: true },
          { label: 'Per km', value: fmtNumber(row.original.costPerKm) },
          { label: 'Fuel logs', value: row.original.approvedFuelLogCount },
        ]}
      />
    ),
  },
  {
    id: 'window',
    accessorKey: 'startedAt',
    header: 'Window',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-44"
        lines={[
          { label: 'Started', value: tableDateTime(row.original.startedAt) },
          { label: 'Ended', value: tableDateTime(row.original.endedAt) },
          { label: 'Benchmark', value: `${fmtNumber(row.original.benchmarkKmPerLiter)} km/l` },
        ]}
      />
    ),
  },
  {
    id: 'anomaly',
    accessorKey: 'anomaly',
    header: 'Anomaly',
    cell: ({ row }) =>
      row.original.anomaly ? <StatusBadge tone="danger">Anomaly flagged</StatusBadge> : '-',
  },
];
