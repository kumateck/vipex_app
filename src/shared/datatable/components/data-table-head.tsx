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
  const cell = cn('bg-muted', sticky && 'sticky top-0 z-10');
  return (
    <TableHeader>
      {table.getHeaderGroups().map((group) => (
        <TableRow key={group.id} className="hover:bg-transparent">
          {selection ? (
            <TableHead className={cn('w-10', cell)}>
              <Checkbox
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
                className={cn('whitespace-nowrap', cell)}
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
