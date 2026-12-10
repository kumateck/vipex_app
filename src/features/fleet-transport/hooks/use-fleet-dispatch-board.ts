import { useMemo, useState } from 'react';
import { useListBranchOptionsQuery } from '@/features/branches';
import { ALL } from '@/shared/layout';
import {
  useGetFleetDispatchBoardQuery,
  useListFleetDriverOptionsQuery,
  useListFleetTripsQuery,
  useListFleetVehicleOptionsQuery,
  type FleetTrip,
} from '../api/fleet-transport.api';

const NONE: FleetTrip[] = [];

export interface DispatchWarning {
  id: string;
  kind: 'route' | 'schedule';
  trip: FleetTrip;
}

/** Dispatch board counts, readiness and warnings, filtered by branch on the client as before. */
export function useFleetDispatchBoard() {
  const [branchId, setBranchId] = useState(ALL);
  const board = useGetFleetDispatchBoardQuery();
  const { data: branches = [] } = useListBranchOptionsQuery();
  const planned = useListFleetTripsQuery({ pageSize: 200, filters: { status: 0 } });
  const active = useListFleetTripsQuery({ pageSize: 200, filters: { status: 1 } });
  const { data: vehicles = [] } = useListFleetVehicleOptionsQuery({ isActive: true });
  const { data: drivers = [] } = useListFleetDriverOptionsQuery();

  const plannedRows = planned.data?.data ?? NONE;
  const activeRows = active.data?.data ?? NONE;

  const result = useMemo(() => {
    const inBranch = (trip: FleetTrip) => branchId === ALL || trip.branchId === branchId;
    const filteredPlanned = plannedRows.filter(inBranch);
    const filteredActive = activeRows.filter(inBranch);
    const busyVehicles = new Set(filteredActive.map((trip) => trip.vehicleId));
    const busyDrivers = new Set(filteredActive.map((trip) => trip.driverEmployeeId));
    const routeWarnings = filteredPlanned.filter((trip) => !trip.routePlanId);
    const scheduleWarnings = filteredPlanned.filter(
      (trip) => !trip.plannedStartAt || !trip.plannedEndAt,
    );
    const warnings: DispatchWarning[] = [
      ...routeWarnings.map((trip) => ({ id: `route-${trip.id}`, kind: 'route' as const, trip })),
      ...scheduleWarnings.map((trip) => ({
        id: `schedule-${trip.id}`,
        kind: 'schedule' as const,
        trip,
      })),
    ];
    return {
      activeTrips: filteredActive,
      warnings,
      availableVehicles: vehicles.filter((vehicle) => !busyVehicles.has(vehicle.id)).length,
      availableDrivers: drivers.filter((driver) => !busyDrivers.has(driver.id)).length,
      routeWarnings: routeWarnings.length,
      scheduleWarnings: scheduleWarnings.length,
    };
  }, [plannedRows, activeRows, vehicles, drivers, branchId]);

  const branchOptions = useMemo(
    () => branches.map((branch) => ({ value: branch.id, label: branch.name })),
    [branches],
  );

  return {
    ...result,
    board: board.data,
    branchId,
    setBranchId,
    branchOptions,
    loading: board.isLoading || planned.isLoading || active.isLoading,
    error: board.error ?? planned.error ?? active.error,
    retry: () => {
      void board.refetch();
      void planned.refetch();
      void active.refetch();
    },
  };
}
