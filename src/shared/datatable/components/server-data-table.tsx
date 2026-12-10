import { useEffect, useMemo } from 'react';
import type { SortingState, VxRow } from '../lib/engine';
import { clampPage } from '../lib/pagination';
import type { DataTableCommonProps } from '../lib/types';
import { DataTableView } from './data-table-view';

export interface ServerDataTableProps<TData extends VxRow> extends DataTableCommonProps<TData> {
  /** The current page of rows, as returned by the backend. */
  rows: readonly TData[] | null | undefined;
  /** 1-based page that was requested. */
  page: number;
  pageSize: number;
  totalRows: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizes?: readonly number[];
  /** Omit when the endpoint cannot sort; headers are then not sortable. */
  sorting?: SortingState;
  onSortingChange?: (sorting: SortingState) => void;
}

const NONE: never[] = [];

/** Table for endpoints that page (and optionally sort) on the backend. Pair with `useServerTable`. */
export function ServerDataTable<TData extends VxRow>({
  rows,
  page,
  pageSize,
  totalRows,
  onPageChange,
  onPageSizeChange,
  pageSizes,
  sorting,
  onSortingChange,
  columns,
  ...view
}: ServerDataTableProps<TData>) {
  const settled = !view.loading && !view.refreshing && !view.error;
  const lastPage = clampPage(page, totalRows, pageSize);
  // Rows deleted elsewhere can leave the requested page past the end: ask for the last real page.
  useEffect(() => {
    if (settled && page !== lastPage) onPageChange(lastPage);
  }, [settled, page, lastPage, onPageChange]);

  const sortable = Boolean(sorting && onSortingChange);
  const shown = useMemo(
    () => (sortable ? columns : columns.map((column) => ({ ...column, enableSorting: false }))),
    [columns, sortable],
  );

  return (
    <DataTableView
      fill={view.maxHeight === undefined}
      {...view}
      columns={shown}
      rows={rows ?? NONE}
      sliceRows={false}
      manualSorting
      sorting={sorting ?? NONE}
      onSortingChange={(next) => onSortingChange?.(next)}
      paging={{ page, pageSize, totalRows, pageSizes, onPageChange, onPageSizeChange }}
    />
  );
}
