import { useMemo } from 'react';
import { serverListProps, useServerTable } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import { useListBranchesQuery } from '../api/branches.api';

/** Server-paged branch list for the signed-in company (same request as before). */
export function useBranchesList() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const filters = useMemo(() => ({ companyId }), [companyId]);
  const table = useServerTable({ filters });
  const result = useListBranchesQuery(table.request, { skip: !companyId });
  return {
    table,
    tableProps: serverListProps(table, result, 'Branches could not be loaded.'),
    filtered: table.search.trim() !== '',
  };
}
