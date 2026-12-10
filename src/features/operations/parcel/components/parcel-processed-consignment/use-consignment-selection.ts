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

  const toggleRow = useCallback(
    (parcel: ProcessedParcel, checked: boolean) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (!checked) {
          next.delete(parcel.id);
          if (next.size === 0) setLockedDestinationId(null);
          return next;
        }
        if (lockedDestinationId && lockedDestinationId !== parcel.destinationId) {
          toast.error('You cannot mix destination branches in a single consignment');
          return prev;
        }
        next.add(parcel.id);
        if (!lockedDestinationId) setLockedDestinationId(parcel.destinationId);
        return next;
      });
    },
    [lockedDestinationId],
  );

  const toggleAllEligible = useCallback(
    (checked: boolean) => {
      if (rows.length === 0) return;
      const destinationId = lockedDestinationId ?? rows[0]?.destinationId ?? null;
      if (!destinationId) return;
      const eligible = rows.filter((row) => row.destinationId === destinationId);
      if (eligible.length === 0) return;
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (!checked) {
          for (const row of eligible) next.delete(row.id);
          if (next.size === 0) setLockedDestinationId(null);
          return next;
        }
        for (const row of eligible) next.add(row.id);
        setLockedDestinationId(destinationId);
        return next;
      });
    },
    [lockedDestinationId, rows],
  );

  const eligibleDestinationId = lockedDestinationId ?? rows[0]?.destinationId ?? null;
  const eligibleRows = eligibleDestinationId
    ? rows.filter((row) => row.destinationId === eligibleDestinationId)
    : [];
  const selectedEligibleCount = eligibleRows.filter((row) => selectedIds.has(row.id)).length;
  const allEligibleSelected =
    eligibleRows.length > 0 && selectedEligibleCount === eligibleRows.length;

  return {
    selectedIds,
    lockedDestinationId,
    reset,
    toggleRow,
    toggleAllEligible,
    allEligibleSelected,
    someEligibleSelected: selectedEligibleCount > 0 && !allEligibleSelected,
  };
}
