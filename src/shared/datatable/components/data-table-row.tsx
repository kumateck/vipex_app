import { columnAlignClass } from '../lib/column-align';
import { memo, type KeyboardEvent, type MouseEvent } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { TableCell, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { RowSelectionControls } from '../hooks/use-row-selection';
import { flexRender, type VxRow, type VxTableRow } from '../lib/engine';
import { opensRow } from '../lib/row-activation';

/** Every second row is tinted so the eye can follow a row across a wide table. */
export const ZEBRA_ROW = 'even:bg-muted/40';

function DataTableRowInner<TData extends VxRow>({
  row,
  selection,
  onRowOpen,
  className,
}: {
  row: VxTableRow<TData>;
  selection: RowSelectionControls | null;
  onRowOpen: ((row: TData) => void) | undefined;
  className: string | undefined;
}) {
  const isSelected = selection?.isSelected(row.id) ?? false;
  const open = onRowOpen
    ? {
        tabIndex: 0,
        onClick: (event: MouseEvent<HTMLTableRowElement>) => {
          if (opensRow(event)) onRowOpen(row.original);
        },
        onKeyDown: (event: KeyboardEvent<HTMLTableRowElement>) => {
          if (event.key === 'Enter' && event.target === event.currentTarget) {
            event.preventDefault();
            onRowOpen(row.original);
          }
        },
      }
    : {};

  return (
    <TableRow
      data-state={isSelected ? 'selected' : undefined}
      {...open}
      className={cn(
        ZEBRA_ROW,
        onRowOpen &&
          'focus-visible:outline-ring cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2',
        className,
      )}
    >
      {selection ? (
        <TableCell className="w-10">
          <Checkbox
            aria-label="Select row"
            checked={isSelected}
            disabled={!selection.canSelect(row.id)}
            onCheckedChange={() => selection.toggleRow(row.id)}
          />
        </TableCell>
      ) : null}
      {row.getVisibleCells().map((cell) => (
        <TableCell
          key={cell.id}
          className={cn(
            'whitespace-normal [overflow-wrap:break-word]',
            columnAlignClass(cell.column.columnDef),
          )}
        >
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </TableCell>
      ))}
    </TableRow>
  );
}

export const DataTableRow = memo(DataTableRowInner) as typeof DataTableRowInner;
