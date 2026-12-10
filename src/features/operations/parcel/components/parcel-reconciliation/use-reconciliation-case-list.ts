import { useCallback, useEffect, useMemo, useState } from 'react';
import { useServerTable } from '@/shared/datatable';
import { useListParcelReconciliationCasesQuery } from '../../api/parcel.api';
import type { ParcelReconciliationQuery } from './types';

/**
 * Paged, sortable case list. A `?search=` deep link (from parcel details) filters the first load;
 * typing replaces it on Enter / Search, so the parcel-backed search never runs on every keystroke.
 */
export function useReconciliationCaseList(args: {
  companyId: string | null;
  branchId: string | null;
  initialSearch: string;
}) {
  const { companyId, branchId, initialSearch } = args;
  const table = useServerTable({ resetKey: `${companyId}|${branchId}`, searchMode: 'submit' });
  const [seed, setSeed] = useState(initialSearch);
  const { setSearch, submitSearch } = table;

  useEffect(() => {
    if (initialSearch) setSearch(initialSearch);
  }, [initialSearch, setSearch]);

  const search = table.request.search ?? (seed || undefined);
  const query = useMemo<ParcelReconciliationQuery>(
    () => ({
      page: table.page,
      pageSize: table.pageSize,
      search,
      sort: table.request.sort,
      filters: { companyId: companyId ?? undefined, branchId: branchId ?? undefined },
    }),
    [branchId, companyId, search, table.page, table.pageSize, table.request.sort],
  );
  const listQuery = useListParcelReconciliationCasesQuery(query, { skip: !companyId });

  const onSearchChange = useCallback(
    (value: string) => {
      setSearch(value);
      if (!value.trim()) setSeed('');
    },
    [setSearch],
  );
  const onSearchSubmit = useCallback(() => {
    setSeed('');
    submitSearch();
  }, [submitSearch]);

  return { table, listQuery, searching: Boolean(search), onSearchChange, onSearchSubmit };
}
