import { useMemo, useState } from 'react';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { type ParcelSearchRow, useSearchParcelsQuery } from '../../api/parcel.api';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

const EMPTY_PARCEL_ROWS: ParcelSearchRow[] = [];

/**
 * Super Search list state. Nothing loads until a term is submitted; Search with the same term on
 * page 1 refetches. Rows are the light search rows; each detail tab loads its own data.
 */
export function useParcelSuperSearch(companyId: string | null) {
  const [searchInput, setSearchInput] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const shouldSearch = submittedSearch.trim().length > 0;

  const listQuery = useSearchParcelsQuery(
    {
      page,
      pageSize,
      sort: [],
      search: shouldSearch ? submittedSearch.trim() : undefined,
      filters: { companyId, includeDeleted: true, undeliveredFirst: true },
    },
    { skip: !companyId || !shouldSearch, refetchOnMountOrArgChange: true },
  );
  const { currentData: data, isFetching, refetch } = listQuery;

  const { data: branchOptions = [] } = useListBranchOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const branchNameById = useMemo(
    () => new Map(branchOptions.map((branch) => [branch.id, branch.name])),
    [branchOptions],
  );

  const rows = data?.data ?? EMPTY_PARCEL_ROWS;
  const rowById = useMemo(() => new Map(rows.map((row) => [row.id, row])), [rows]);

  const submitSearch = () => {
    const term = searchInput.trim();
    if (!companyId || !term) return;
    if (term === submittedSearch && page === 1) {
      void refetch();
      return;
    }
    setSubmittedSearch(term);
    setPage(1);
  };

  return {
    searchInput,
    setSearchInput,
    submitSearch,
    shouldSearch,
    rows,
    rowById,
    meta: data?.meta,
    page,
    pageSize,
    onPageChange: setPage,
    onPageSizeChange: (size: number) => {
      setPageSize(size);
      setPage(1);
    },
    loading: isFetching && !data,
    refreshing: isFetching && Boolean(data),
    error: listQuery.error ? 'Parcels could not be searched.' : null,
    onRetry: () => void refetch(),
    branchNameById,
  };
}
