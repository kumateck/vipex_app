import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import type { ProcessedParcel } from '../../api/parcel.api';

/** Row selection locked to one destination branch per consignment. */
export function useConsignmentSelection(rows: readonly ProcessedParcel[]) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lockedDestinationId, setLockedDestinationId] = useState<string | null>(null);

  const reset = useCallback(() => {
    setSelectedIds(new Set());
    setLockedDestinationId(null);
  }, []);

  /**
   * Shared table selection. The first ticked row locks the destination branch; rows for another
   * destination cannot be ticked (see `isSelectable`) and are dropped from a select-all.
   */
  const setSelection = useCallback(
    (next: ReadonlySet<string>) => {
      const byId = new Map(rows.map((row) => [row.id, row]));
      let lock = lockedDestinationId;
      if (!lock) {
        const firstAdded = [...next].find((id) => !selectedIds.has(id));
        lock = (firstAdded && byId.get(firstAdded)?.destinationId) || null;
      }
      const kept = new Set(
        [...next].filter((id) => selectedIds.has(id) || byId.get(id)?.destinationId === lock),
      );
      if (kept.size < next.size && next.size - selectedIds.size === 1) {
        toast.error('You cannot mix destination branches in a single consignment');
      }
      setSelectedIds(kept);
      setLockedDestinationId(kept.size === 0 ? null : lock);
    },
    [lockedDestinationId, rows, selectedIds],
  );

  const isSelectable = useCallback(
    (row: ProcessedParcel) => !lockedDestinationId || row.destinationId === lockedDestinationId,
    [lockedDestinationId],
  );

  return {
    selectedIds,
    lockedDestinationId,
    reset,
    setSelection,
    isSelectable,
  };
}
