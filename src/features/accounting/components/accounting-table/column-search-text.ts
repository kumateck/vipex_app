import type { VxColumnDef, VxRow } from '@/shared/datatable';

/**
 * Text a row is searched by: the value of every column that has an accessor, the same values the
 * legacy table's global search looked at.
 */
export function columnSearchText<TRow extends VxRow>(
  columns: readonly VxColumnDef<TRow>[],
): (row: TRow) => string {
  return (row) => {
    const parts: string[] = [];
    columns.forEach((column, index) => {
      let value: unknown;
      if ('accessorFn' in column && typeof column.accessorFn === 'function') {
        value = column.accessorFn(row, index);
      } else if ('accessorKey' in column && column.accessorKey !== undefined) {
        value = (row as Record<string, unknown>)[String(column.accessorKey)];
      }
      if (value !== null && value !== undefined) parts.push(String(value));
    });
    return parts.join(' ');
  };
}
