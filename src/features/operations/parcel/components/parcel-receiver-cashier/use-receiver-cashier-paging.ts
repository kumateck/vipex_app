import { useCallback, useState } from 'react';
import { pageMetaFromServer, type SortingState } from '@/shared/datatable';
import type { useParcelReceiverCashierWorkflow } from './use-parcel-receiver-cashier-workflow';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

type Table = ReturnType<typeof useParcelReceiverCashierWorkflow>['table'];

/**
 * Page, page size and (only where the list is not in queue or delivered order) column sorting for
 * `ServerDataTable`, sent through the workflow's existing `handleRequestChange`.
 */
export function useReceiverCashierPaging(table: Table, sortable: boolean) {
  const { query, rows, listQuery, handleRequestChange } = table;
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  const [sorting, setSorting] = useState<SortingState>([]);
  const request = useCallback(
    (next: { page: number; pageSize?: number; sorting?: SortingState }) =>
      handleRequestChange({
        page: next.page,
        pageSize: next.pageSize ?? pageSize,
        sort: (next.sorting ?? sorting).map((item) => ({
          field: item.id,
          direction: item.desc ? ('desc' as const) : ('asc' as const),
        })),
      }),
    [handleRequestChange, pageSize, sorting],
  );
  const meta = listQuery.currentData?.meta;
  return {
    rows,
    page,
    pageSize,
    totalRows: pageMetaFromServer(meta, { page, pageSize }, rows.length).totalRows,
    onPageChange: (next: number) => request({ page: next }),
    onPageSizeChange: (size: number) => request({ page: 1, pageSize: size }),
    sorting: sortable ? sorting : undefined,
    onSortingChange: sortable
      ? (next: SortingState) => {
          setSorting(next);
          request({ page: 1, sorting: next });
        }
      : undefined,
    loading: listQuery.isFetching && !listQuery.currentData,
    refreshing: listQuery.isFetching && Boolean(listQuery.currentData),
    error: listQuery.error ? 'Receiver cashier parcels could not be loaded.' : null,
    onRetry: () => void listQuery.refetch(),
  };
}
