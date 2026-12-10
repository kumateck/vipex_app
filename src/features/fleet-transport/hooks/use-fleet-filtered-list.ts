import { useMemo, useState } from 'react';
import { useServerTable } from '@/shared/datatable';
import { ALL } from '@/shared/layout';

/**
 * Search, status and vehicle filters for a server-paged fleet list (trips, fuel logs). The request
 * carries the same page, page size, search and `status`/`vehicleId` filters as before; "All" sends
 * no filter. Any change returns to page 1.
 */
export function useFleetFilteredList() {
  const [status, setStatus] = useState(ALL);
  const [vehicleId, setVehicleId] = useState(ALL);
  const filters = useMemo(
    () => ({
      status: status === ALL ? undefined : Number(status),
      vehicleId: vehicleId === ALL ? undefined : vehicleId,
    }),
    [status, vehicleId],
  );
  const table = useServerTable({ filters });
  const filtered = table.search.trim() !== '' || status !== ALL || vehicleId !== ALL;

  const reset = () => {
    table.setSearch('');
    setStatus(ALL);
    setVehicleId(ALL);
  };

  return { table, status, setStatus, vehicleId, setVehicleId, filtered, reset };
}
