import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { FleetFuelLog } from '../../api/fleet-transport.api';
import { FUEL_LOG_STATUS } from '../../utils/fleet-labels';

/** Unknown values read as Draft, as before. */
export const fuelLogStatus = (value: number) => FUEL_LOG_STATUS[value] ?? FUEL_LOG_STATUS[0]!;

/** Log no., Vehicle (plate, station, odometer), Fuel (litres, cost), Status, Recorded (by). */
export function useFleetFuelLogColumns() {
  return useMemo<VxColumnDef<FleetFuelLog>[]>(
    () => [
      { accessorKey: 'logNo', header: 'Log no.', enableHiding: false },
      {
        id: 'vehicle',
        header: 'Vehicle',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Plate', value: row.original.vehiclePlateNumber, strong: true },
              { label: 'Station', value: row.original.stationName },
              {
                label: 'Odometer (km)',
                value: row.original.odometerKm?.toLocaleString() ?? null,
              },
            ]}
          />
        ),
      },
      {
        id: 'fuel',
        header: 'Fuel',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-32"
            lines={[
              { label: 'Liters', value: row.original.liters.toLocaleString(), strong: true },
              { label: 'Cost', value: row.original.fuelCostPsw.toLocaleString() },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = fuelLogStatus(row.original.status);
          return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
        },
      },
      {
        id: 'loggedBy',
        header: 'Logged by',
        cell: ({ row }) => row.original.loggedByName ?? '-',
      },
    ],
    [],
  );
}
