import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { MAX_BULK_ARRIVAL_PARCELS } from '@/shared/shipments/bulk-arrival';
import { type ParcelSearchRow, useMarkParcelsReceivedMutation } from '../api/parcel.api';

function getErrorMessage(error: unknown) {
  if (
    error &&
    typeof error === 'object' &&
    'data' in error &&
    typeof (error as { data?: { message?: unknown } }).data?.message === 'string'
  ) {
    return (error as { data: { message: string } }).data.message;
  }
  return getApplicationErrorMessage(error, '') || 'Failed to mark selected parcels as arrived';
}

export function useIncomingParcelBatchArrival(input: {
  rows: ParcelSearchRow[];
  onArrived: () => Promise<unknown>;
}) {
  const { rows, onArrived } = input;
  const [selectedById, setSelectedById] = useState<Map<string, ParcelSearchRow>>(() => new Map());
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [markParcelsReceived, { isLoading }] = useMarkParcelsReceivedMutation();

  const selectedParcels = useMemo(() => [...selectedById.values()], [selectedById]);
  const selectedIds = useMemo(() => [...selectedById.keys()], [selectedById]);
  const setSelection = useCallback(
    (ids: ReadonlySet<string>) => {
      if (ids.size > MAX_BULK_ARRIVAL_PARCELS) {
        toast.error(`Select no more than ${MAX_BULK_ARRIVAL_PARCELS} parcels at a time`);
        return;
      }
      const onPage = new Map(rows.map((parcel) => [parcel.id, parcel]));
      const next = new Map<string, ParcelSearchRow>();
      for (const id of ids) {
        const parcel = selectedById.get(id) ?? onPage.get(id);
        if (parcel) next.set(id, parcel);
      }
      setSelectedById(next);
    },
    [rows, selectedById],
  );
  const selectedIdSet = useMemo(() => new Set(selectedById.keys()), [selectedById]);

  const clearSelection = useCallback(() => setSelectedById(new Map()), []);
  const removeSelection = useCallback((parcelId: string) => {
    setSelectedById((current) => {
      if (!current.has(parcelId)) return current;
      const next = new Map(current);
      next.delete(parcelId);
      return next;
    });
  }, []);
  const isSelected = useCallback((parcelId: string) => selectedById.has(parcelId), [selectedById]);

  const confirmArrival = useCallback(
    async (receivingOfficeId?: string) => {
      if (selectedIds.length === 0) return;
      try {
        const result = await markParcelsReceived({
          parcelIds: selectedIds,
          receivingOfficeId,
        }).unwrap();
        setSelectedById(new Map());
        setIsConfirmationOpen(false);
        toast.success(
          `${result.updatedCount} ${result.updatedCount === 1 ? 'parcel' : 'parcels'} marked as arrived`,
        );
        await onArrived();
      } catch (error) {
        toast.error(getErrorMessage(error));
      }
    },
    [markParcelsReceived, onArrived, selectedIds],
  );

  return {
    clearSelection,
    confirmArrival,
    isConfirmationOpen,
    isSelected,
    isLoading,
    removeSelection,
    selectedCount: selectedIds.length,
    selectedIdSet,
    selectedParcels,
    setIsConfirmationOpen,
    setSelection,
  };
}
