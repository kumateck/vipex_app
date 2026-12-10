import * as React from 'react';
import type { VxRow } from '@/shared/datatable';
import type { DataTableProps, TableSize } from './types';
import { useDataTable } from './useDataTable';
import {
  DataTableBody,
  DataTableHeader,
  DataTablePagination,
  DataTableSkeleton,
  DataTableToolbar,
  DataTableVirtualBody,
} from './components';

import { Table as UiTable } from '@/components/ui/table';
import { cn } from '@/lib/utils';

export function DataTable<TData extends VxRow, TValue, TFilters = Record<string, unknown>>(
  props: DataTableProps<TData, TValue, TFilters>,
) {
  const {
    tableSize: initialTableSize = 'medium',
    enableVirtualization = false,
    stickyHeader = false,
    loading = false,
    className,
    emptyMessage = 'No results.',
    searchColumn,
    searchPlaceholder,
    pageSizeOptions,
  } = props;

  const [tableSize, setTableSize] = React.useState<TableSize>(initialTableSize);
  const { table, state } = useDataTable(props);
  const parentRef = React.useRef<HTMLDivElement | null>(null);
  // Rows already on screen stay visible during a refresh; the skeleton is only for an empty table.
  const hasRows = props.data.length > 0;
  const showSkeleton = loading && !hasRows;

  return (
    <div className={cn('w-full space-y-4', className)}>
      <DataTableToolbar
        table={table}
        tableSize={tableSize}
        setTableSize={setTableSize}
        globalFilter={state.globalFilter}
        setGlobalFilter={state.onGlobalFilterChange}
        searchColumn={searchColumn}
        searchPlaceholder={searchPlaceholder}
        showSearch={props.showSearch}
      />

      <div
        ref={parentRef}
        aria-busy={loading || undefined}
        className={cn(
          'relative rounded-md border',
          enableVirtualization ? 'h-[600px] overflow-auto' : 'overflow-hidden',
        )}
      >
        {loading && hasRows ? (
          <span
            role="status"
            className="absolute right-2 top-2 z-10 rounded bg-background/90 px-2 py-0.5 text-xs text-muted-foreground shadow-sm"
          >
            Updating…
          </span>
        ) : null}
        <UiTable
          className={cn(
            tableSize === 'small' ? 'text-sm' : tableSize === 'large' ? 'text-lg' : '',
            stickyHeader && 'relative',
          )}
        >
          <DataTableHeader table={table} sticky={stickyHeader} />

          {showSkeleton ? (
            <DataTableSkeleton columnCount={props.columns.length} rowCount={10} />
          ) : enableVirtualization ? (
            <DataTableVirtualBody table={table} parentRef={parentRef} tableSize={tableSize} />
          ) : (
            <DataTableBody
              table={table}
              isLoading={showSkeleton}
              columns={props.columns}
              emptyMessage={emptyMessage}
            />
          )}
        </UiTable>
      </div>

      <DataTablePagination
        table={table}
        mode={props.mode}
        meta={props.mode === 'server' ? props.meta : undefined}
        pageSizeOptions={pageSizeOptions}
      />
    </div>
  );
}

export * from './types';
export * from './useDataTable';
export * from './server';
