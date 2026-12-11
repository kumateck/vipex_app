import { useCallback, useMemo, useState } from 'react';
import { ParcelStatus } from '@/db/schemas/enums';
import type { SortingState } from '@/shared/datatable';
import { useSearchParcelsQuery } from '../../api/parcel.api';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

/**
 * Manual receive search: incoming in-transit parcels for this branch. Nothing loads until a term
 * is submitted (parcel search, heavy-read pool); Search with the same term on page 1 refetches.
 */
export function useManualReceiveList(companyId: string | null, branchId: string | null) {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [sorting, setSorting] = useState<SortingState>([]);

  const query = useMemo(
    () => ({
      page,
      pageSize,
      search: search || undefined,
      sort: sorting.map((item) => ({
        field: item.id,
        direction: item.desc ? ('desc' as const) : ('asc' as const),
      })),
      filters: { companyId, destinationId: branchId, status: ParcelStatus.IN_TRANSIT },
    }),
    [branchId, companyId, page, pageSize, search, sorting],
  );
  const result = useSearchParcelsQuery(query, {
    skip: !companyId || !branchId || !search,
    refetchOnMountOrArgChange: true,
  });
  const { refetch } = result;

  const submit = useCallback(() => {
    const term = searchInput.trim();
    if (!term) return;
    if (companyId && branchId && term === search && page === 1) {
      void refetch();
      return;
    }
    setSearch(term);
    setPage(1);
  }, [branchId, companyId, page, refetch, search, searchInput]);

  return {
    searchInput,
    setSearchInput,
    submit,
    search,
    result,
    page,
    pageSize,
    sorting,
    onPageChange: setPage,
    onPageSizeChange: (size: number) => {
      setPageSize(size);
      setPage(1);
    },
    onSortingChange: (next: SortingState) => {
      setSorting(next);
      setPage(1);
    },
  };
}
