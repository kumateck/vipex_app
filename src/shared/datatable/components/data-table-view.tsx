import { TableFooter } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { useRowSelection } from '../hooks/use-row-selection';
import { useTableEngine } from '../hooks/use-table-engine';
import type { VxRow } from '../lib/engine';
import { pageSlice } from '../lib/pagination';
import type { DataTableViewProps } from '../lib/types';
import { ColumnToggle } from './column-toggle';
import { DataTableBody } from './data-table-body';
import { DataTableFooter } from './data-table-footer';
import { DataTableHead } from './data-table-head';
import { StaleRowsNotice } from './data-table-states';

/** Least room, in px, for a column without a declared width before the table scrolls sideways. */
const FLEXIBLE_COLUMN_WIDTH = 200;

/** The shared table: each variant renders this with its own paging and sorting decisions. */
export function DataTableView<TData extends VxRow>(props: DataTableViewProps<TData>) {
  const {
    label,
    tableId,
    columns,
    rows,
    getRowId,
    sorting,
    onSortingChange,
    manualSorting,
    sliceRows,
    paging,
    loading = false,
    refreshing = false,
    error = null,
    onRetry,
    emptyTitle,
    emptyDescription,
    selection,
    onRowOpen,
    rowClassName,
    toolbar,
    bulkActions,
    footer,
    className,
    columnToggle = false,
    maxHeight,
    fill = false,
  } = props;
  const { table, toggleColumns, setColumnVisible, showAllColumns } = useTableEngine({
    tableId,
    columns,
    rows,
    getRowId,
    sorting,
    onSortingChange,
    manualSorting,
  });
  const sorted = table.getRowModel().rows;
  const visible = sliceRows && paging ? pageSlice(sorted, paging.page, paging.pageSize) : sorted;
  const selectionControls = useRowSelection(selection, visible);
  const visibleColumns = table.getVisibleLeafColumns();
  const columnCount = visibleColumns.length + (selection ? 1 : 0);
  const hasColumnWidths = visibleColumns.some((column) => Boolean(column.columnDef.size));
  const minWidth = hasColumnWidths
    ? visibleColumns.reduce(
        (sum, column) => sum + (column.columnDef.size || FLEXIBLE_COLUMN_WIDTH),
        selection ? 40 : 0,
      )
    : undefined;
  const scrolls = fill || Boolean(maxHeight);
  const showBulk = Boolean(bulkActions) && (selectionControls?.count ?? 0) > 0;

  return (
    <div
      className={cn(
        'border-surface-border bg-card min-w-0 overflow-hidden rounded-lg border',
        fill && 'flex flex-col',
        className,
      )}
      data-table-fill={fill || undefined}
      aria-busy={loading || refreshing}
    >
      {toolbar || columnToggle || showBulk ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
          <div className="min-w-0 flex-1">{showBulk ? bulkActions : toolbar}</div>
          {columnToggle ? (
            <ColumnToggle
              columns={toggleColumns}
              onToggle={setColumnVisible}
              onReset={showAllColumns}
            />
          ) : null}
        </div>
      ) : null}
      {error && visible.length > 0 ? <StaleRowsNotice error={error} onRetry={onRetry} /> : null}
      <div
        data-slot="table-container"
        className={cn(
          'relative w-full overflow-x-auto',
          scrolls && 'overflow-y-auto overscroll-contain',
          fill && 'min-h-0 flex-1',
        )}
        style={maxHeight && !fill ? { maxHeight } : undefined}
      >
        <table
          data-slot="table"
          data-wrap="words"
          className={cn(
            'w-full caption-bottom text-sm',
            hasColumnWidths ? 'table-fixed' : 'table-auto',
            refreshing && 'opacity-70 transition-opacity',
          )}
          style={minWidth ? { minWidth } : undefined}
        >
          <caption className="sr-only">{label}</caption>
          <DataTableHead table={table} selection={selectionControls} sticky={scrolls} />
          <DataTableBody
            rows={visible}
            columnCount={columnCount}
            skeletonRows={Math.min(paging?.pageSize ?? 8, 8)}
            selection={selectionControls}
            loading={loading}
            error={error}
            onRetry={onRetry}
            emptyTitle={emptyTitle}
            emptyDescription={emptyDescription}
            onRowOpen={onRowOpen}
            rowClassName={rowClassName}
          />
          {footer && visible.length > 0 ? <TableFooter>{footer}</TableFooter> : null}
        </table>
      </div>
      {paging ? (
        <DataTableFooter
          paging={paging}
          rowsOnPage={visible.length}
          refreshing={refreshing}
          selectedCount={selectionControls?.count ?? null}
        />
      ) : null}
    </div>
  );
}
