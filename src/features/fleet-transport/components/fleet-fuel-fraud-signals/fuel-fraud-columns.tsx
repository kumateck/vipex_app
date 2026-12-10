import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge, type StatusTone } from '@/shared/layout';
import type { FleetFuelFraudSignalsResponse } from '../../api/fleet-transport.api';
import { fmtNumber } from '../../utils/fleet-format';

export type FraudRow = FleetFuelFraudSignalsResponse['data'][number];

const RISK_TONE: Record<string, StatusTone> = { high: 'danger', medium: 'warning', low: 'info' };
const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

export const FUEL_FRAUD_COLUMNS: VxColumnDef<FraudRow>[] = [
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
    id: 'risk',
    accessorKey: 'ruleHits',
    header: 'Risk',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          {
            label: 'Level',
            value: (
              <StatusBadge tone={RISK_TONE[row.original.riskLevel] ?? 'neutral'}>
                {row.original.riskLevel.toUpperCase()}
              </StatusBadge>
            ),
          },
          { label: 'Rule hits', value: row.original.ruleHits },
        ]}
      />
    ),
  },
  {
    id: 'measures',
    accessorKey: 'variancePct',
    header: 'Measures',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Variance', value: `${fmtNumber(row.original.variancePct)}%` },
          { label: 'Cost/KM', value: fmtNumber(row.original.costPerKm) },
        ]}
      />
    ),
  },
  {
    id: 'flags',
    header: 'Flags',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'High variance', value: yesNo(row.original.flags.highVariance) },
          { label: 'High cost/km', value: yesNo(row.original.flags.highCostPerKm) },
          { label: 'Rapid refuel', value: yesNo(row.original.flags.rapidRefuelPattern) },
        ]}
      />
    ),
  },
];
