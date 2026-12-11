import { useState } from 'react';
import type { SortingState, VxRow } from '../lib/engine';
import { clampPage } from '../lib/pagination';
import type { DataTableCommonProps } from '../lib/types';
import { DataTableView } from './data-table-view';
import { DEFAULT_PAGE_SIZE } from '../lib/pagination';

export interface ClientDataTableProps<TData extends VxRow> extends DataTableCommonProps<TData> {
  /** Every row; the table sorts and pages them in the browser. */
  rows: readonly TData[] | null | undefined;
  initialPageSize?: number;
  pageSizes?: readonly number[];
  initialSorting?: SortingState;
}

const NONE: never[] = [];

/** Table for lists the backend returns whole. */
export function ClientDataTable<TData extends VxRow>({
  rows,
  initialPageSize = DEFAULT_PAGE_SIZE,
  pageSizes,
  initialSorting = NONE,
  ...view
}: ClientDataTableProps<TData>) {
  const all = rows ?? NONE;
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [requestedPage, setPage] = useState(1);
  // A refetch or delete can shrink the list: stay on the nearest valid page.
  const page = clampPage(requestedPage, all.length, pageSize);

  return (
    <DataTableView
      fill={view.maxHeight === undefined}
      {...view}
      rows={all}
      sorting={sorting}
      manualSorting={false}
      sliceRows
      onSortingChange={(next) => {
        setSorting(next);
        setPage(1);
      }}
      paging={{
        page,
        pageSize,
        totalRows: all.length,
        pageSizes,
        onPageChange: setPage,
        onPageSizeChange: (size) => {
          setPageSize(size);
          setPage(1);
        },
      }}
    />
  );
}
