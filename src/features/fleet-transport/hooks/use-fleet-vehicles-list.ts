import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback } from 'react';
import { toast } from 'sonner';
import { useServerTable } from '@/shared/datatable';
import {
  useListFleetVehicleComplianceAlertsQuery,
  useListFleetVehiclesQuery,
  useUpdateFleetVehicleMutation,
  type FleetVehicle,
} from '../api/fleet-transport.api';

/** Vehicles list: server search and paging, 30-day compliance alerts, activate/deactivate. */
export function useFleetVehiclesList() {
  const table = useServerTable();
  const result = useListFleetVehiclesQuery(table.request);
  const { data: complianceAlerts } = useListFleetVehicleComplianceAlertsQuery({
    horizonDays: 30,
    limit: 200,
  });
  const [updateVehicle, { isLoading: isUpdating }] = useUpdateFleetVehicleMutation();

  const toggleActive = useCallback(
    async (vehicle: FleetVehicle) => {
      try {
        await updateVehicle({ id: vehicle.id, body: { isActive: !vehicle.isActive } }).unwrap();
        toast.success(vehicle.isActive ? 'Vehicle deactivated' : 'Vehicle activated');
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to update vehicle status');
      }
    },
    [updateVehicle],
  );

  return { table, result, alerts: complianceAlerts?.summary, isUpdating, toggleActive };
}
