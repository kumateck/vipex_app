import { useCallback, useMemo, useState } from 'react';
import { useServerTable } from '@/shared/datatable';
import { ALL } from '@/shared/layout';
import { useListReconciliationBranchOptionsQuery } from '../api/reconciliation.api';

/** Search, status and branch filters with server paging, shared by sessions and bank settlements. */
export function useReconciliationListFilters() {
  const [status, setStatus] = useState(ALL);
  const [branchId, setBranchId] = useState(ALL);
  const { data: branches = [] } = useListReconciliationBranchOptionsQuery();
  // Same filter keys the API always received.
  const filters = useMemo(
    () => ({
      status: status === ALL ? undefined : Number(status),
      branchId: branchId === ALL ? undefined : branchId,
    }),
    [branchId, status],
  );
  const table = useServerTable({ filters });
  const branchOptions = useMemo(
    () => branches.map((branch) => ({ value: branch.id, label: branch.name })),
    [branches],
  );
  const { setSearch } = table;
  const reset = useCallback(() => {
    setSearch('');
    setStatus(ALL);
    setBranchId(ALL);
  }, [setSearch]);
  const filtered = table.search.trim() !== '' || status !== ALL || branchId !== ALL;
  return { table, status, setStatus, branchId, setBranchId, branchOptions, reset, filtered };
}
