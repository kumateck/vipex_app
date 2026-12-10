import { TableBody } from '@/components/ui/table';
import type { RowSelectionControls } from '../hooks/use-row-selection';
import type { VxRow, VxTableRow } from '../lib/engine';
import type { DataTableViewProps } from '../lib/types';
import { DataTableRow } from './data-table-row';
import { DataTableMessage, DataTableSkeleton } from './data-table-states';

type BodyProps<TData extends VxRow> = Pick<
  DataTableViewProps<TData>,
  'loading' | 'error' | 'onRetry' | 'emptyTitle' | 'emptyDescription' | 'onRowOpen' | 'rowClassName'
> & {
  rows: readonly VxTableRow<TData>[];
  columnCount: number;
  skeletonRows: number;
  selection: RowSelectionControls | null;
};

/** Chooses between placeholder rows, a load failure, an empty list, and the rows themselves. */
export function DataTableBody<TData extends VxRow>({
  rows,
  columnCount,
  skeletonRows,
  selection,
  loading,
  error,
  onRetry,
  emptyTitle = 'Nothing to show',
  emptyDescription,
  onRowOpen,
  rowClassName,
}: BodyProps<TData>) {
  if (rows.length > 0) {
    return (
      <TableBody>
        {rows.map((row) => (
          <DataTableRow
            key={row.id}
            row={row}
            selection={selection}
            onRowOpen={onRowOpen}
            className={rowClassName?.(row.original)}
          />
        ))}
      </TableBody>
    );
  }
  return (
    <TableBody>
      {loading ? (
        <DataTableSkeleton columns={columnCount} rows={skeletonRows} />
      ) : error ? (
        <DataTableMessage
          columns={columnCount}
          tone="error"
          title="This list could not be loaded"
          description={error}
          action={onRetry ? { label: 'Retry', onClick: onRetry } : undefined}
        />
      ) : (
        <DataTableMessage
          columns={columnCount}
          tone="empty"
          title={emptyTitle}
          description={emptyDescription}
        />
      )}
    </TableBody>
  );
}
