import { useMemo, useState } from 'react';
import { useGetFleetMaintenanceReliabilityTrendsQuery } from '../api/fleet-transport.api';

/** Reliability trends for a window, with each breakdown mapped to one row shape. */
export function useFleetReliabilityTrends() {
  const [windowDays, setWindowDays] = useState('90');
  const query = useGetFleetMaintenanceReliabilityTrendsQuery({
    windowDays: Number(windowDays) || 90,
  });
  const data = query.data;
  const breakdowns = useMemo(
    () => ({
      monthly: (data?.monthly ?? []).map((row) => ({ ...row, rowId: row.month, name: row.month })),
      vehicles: (data?.byVehicle ?? []).map((row) => ({
        ...row,
        rowId: row.vehicleId,
        name: row.vehiclePlateNumber ?? row.vehicleId,
      })),
      branches: (data?.byBranch ?? []).map((row, index) => ({
        ...row,
        rowId: `${row.branchId ?? 'unassigned'}-${index}`,
        name: row.branchId ?? 'Unassigned Branch',
      })),
      classes: (data?.byVehicleClass ?? []).map((row) => ({
        ...row,
        rowId: row.vehicleClass,
        name: row.vehicleClass,
      })),
    }),
    [data],
  );
  return { windowDays, setWindowDays, query, breakdowns };
}
