import { columnAlignClass } from '../lib/column-align';
import { Checkbox } from '@/components/ui/checkbox';
import { TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { RowSelectionControls } from '../hooks/use-row-selection';
import { flexRender, type VxRow, type VxTable } from '../lib/engine';
import { SortHeaderButton } from './sort-header-button';

const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const;

export function DataTableHead<TData extends VxRow>({
  table,
  selection,
  sticky,
}: {
  table: VxTable<TData>;
  selection: RowSelectionControls | null;
  /** Keeps header cells in view while rows scroll inside a height-limited table. */
  sticky: boolean;
}) {
  // Quiet, opaque header band (as in ORYX): no rule under it, so rows scroll beneath cleanly.
  const cell = cn('bg-muted text-foreground', sticky && 'sticky top-0 z-10');
  return (
    <TableHeader className="[&_tr]:border-0">
      {table.getHeaderGroups().map((group) => (
        <TableRow key={group.id} className="border-0 hover:bg-transparent">
          {selection ? (
            <TableHead className={cn('w-10', cell)}>
              <Checkbox
                className="border-muted-foreground"
                aria-label="Select all rows on this page"
                disabled={!selection.canSelectAny}
                onCheckedChange={selection.togglePage}
                checked={
                  selection.pageState === 'all' && selection.canSelectAny
                    ? true
                    : selection.pageState === 'some'
                      ? 'indeterminate'
                      : false
                }
              />
            </TableHead>
          ) : null}
          {group.headers.map((header) => {
            const direction = header.column.getIsSorted();
            const sortable = header.column.getCanSort();
            const width = header.column.columnDef.size;
            const content = header.isPlaceholder
              ? null
              : flexRender(header.column.columnDef.header, header.getContext());
            return (
              <TableHead
                key={header.id}
                colSpan={header.colSpan}
                className={cn('whitespace-normal', cell, columnAlignClass(header.column.columnDef))}
                style={width ? { width } : undefined}
                aria-sort={sortable ? (direction ? ARIA_SORT[direction] : 'none') : undefined}
              >
                {sortable && content !== null ? (
                  <SortHeaderButton
                    direction={direction}
                    onToggle={header.column.getToggleSortingHandler()}
                  >
                    {content}
                  </SortHeaderButton>
                ) : (
                  content
                )}
              </TableHead>
            );
          })}
        </TableRow>
      ))}
    </TableHeader>
  );
}
