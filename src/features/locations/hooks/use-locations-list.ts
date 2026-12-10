import { useMemo } from 'react';
import { serverListProps, useServerTable } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import { useListLocationsQuery } from '../api/locations.api';

/** Server-paged location list for the signed-in company (same request as before). */
export function useLocationsList() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const filters = useMemo(() => ({ companyId }), [companyId]);
  const table = useServerTable({ filters });
  const result = useListLocationsQuery(table.request, { skip: !companyId });
  return {
    table,
    tableProps: serverListProps(table, result, 'Locations could not be loaded.'),
    filtered: table.search.trim() !== '',
  };
}
