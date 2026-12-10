/** Column alignment, set with `meta: { align: 'right' }` on a column (amounts and counts). */
export type ColumnAlign = 'left' | 'right';

/** Reads a column's alignment. Numbers are right-aligned with tabular figures, heading included. */
export function columnAlignClass(columnDef: { meta?: unknown }) {
  const align = (columnDef.meta as { align?: ColumnAlign } | undefined)?.align;
  return align === 'right' ? 'text-right tabular-nums' : undefined;
}
