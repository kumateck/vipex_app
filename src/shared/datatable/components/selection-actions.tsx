import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

export interface SelectionActionsProps {
  /** Rows selected, on every page. The bar renders nothing at 0. */
  count: number;
  /** Singular name of a row, for "3 parcels selected". */
  noun?: string;
  /** Plural when it is not `${noun}s`. */
  plural?: string;
  onClear: () => void;
  /** Disables Clear while a bulk action runs. */
  busy?: boolean;
  /** The bulk actions, usually buttons that name the count ("Mark 3 arrived"). */
  children: ReactNode;
}

/**
 * Bulk actions for the selected rows, as in ORYX: pass it to a shared table's `bulkActions`. It
 * takes the toolbar's place only while rows are selected, so pages show no bulk buttons until
 * the user ticks a row.
 */
export function SelectionActions({
  count,
  noun = 'row',
  plural,
  onClear,
  busy = false,
  children,
}: SelectionActionsProps) {
  if (count === 0) return null;
  return (
    <div
      className="flex min-h-control flex-wrap items-center gap-2"
      role="group"
      aria-label="Selected rows"
    >
      <span className="text-sm font-medium" role="status">
        {count} {count === 1 ? noun : (plural ?? `${noun}s`)} selected
      </span>
      {children}
      <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={onClear}>
        Clear
      </Button>
    </div>
  );
}
