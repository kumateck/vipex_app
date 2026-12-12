import { useCallback, useMemo } from 'react';
import { pageMetaFromServer, type SortingState } from '@/shared/datatable';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

type SortField = { field: string; direction: 'asc' | 'desc' };

export interface QueryTablePagingInput {
  /** The screen's existing list request (page, page size and sort as sent to the server). */
  query: { page?: number; pageSize?: number; sort?: SortField[] };
  meta: { page?: number; pageSize?: number; totalRecords?: number } | null | undefined;
  rowCount: number;
  /** The screen's existing handler; it keeps its own search and filters. */
  onRequestChange: (next: { page: number; pageSize: number; sort: SortField[] }) => void;
}

/**
 * `ServerDataTable` paging and sorting props for screens that keep their list request in their
 * own state (a legacy `onRequestChange` handler). The request shape sent to the server is unchanged.
 */
export function useQueryTablePaging({
  query,
  meta,
  rowCount,
  onRequestChange,
}: QueryTablePagingInput) {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  const sort = query.sort;
  const sorting = useMemo<SortingState>(
    () => (sort ?? []).map((item) => ({ id: item.field, desc: item.direction === 'desc' })),
    [sort],
  );
  const request = useCallback(
    (next: { page: number; pageSize?: number; sorting?: SortingState }) =>
      onRequestChange({
        page: next.page,
        pageSize: next.pageSize ?? pageSize,
        sort: (next.sorting ?? sorting).map((item) => ({
          field: item.id,
          direction: item.desc ? 'desc' : 'asc',
        })),
      }),
    [onRequestChange, pageSize, sorting],
  );
  return {
    page,
    pageSize,
    totalRows: pageMetaFromServer(meta, { page, pageSize }, rowCount).totalRows,
    onPageChange: (next: number) => request({ page: next }),
    onPageSizeChange: (size: number) => request({ page: 1, pageSize: size }),
    sorting,
    onSortingChange: (next: SortingState) => request({ page: 1, sorting: next }),
  };
}
