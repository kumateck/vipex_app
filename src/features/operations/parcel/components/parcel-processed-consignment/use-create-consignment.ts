import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/auth-store';
import {
  type ProcessedParcel,
  useAddConsignmentItemsMutation,
  useCreateConsignmentMutation,
} from '../../api/parcel.api';
import type { ConsignmentPrintPayload } from './consignment-print-controller';
import { getTodayDateOnlyLocal } from './processed-consignment-utils';

/** Creates a consignment from the selected parcels, then queues its manifest for printing. */
export function useCreateConsignment(args: {
  companyId: string | null;
  isHeadOffice: boolean;
  appliedSourceId: string | null;
  branchNameById: Map<string, string>;
  rows: readonly ProcessedParcel[];
  selectedIds: Set<string>;
  lockedDestinationId: string | null;
  onCreated: () => unknown;
}) {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const [createConsignment, { isLoading: isCreating }] = useCreateConsignmentMutation();
  const [addConsignmentItems, { isLoading: isAddingItems }] = useAddConsignmentItemsMutation();
  const [printPayload, setPrintPayload] = useState<ConsignmentPrintPayload | null>(null);
  const clearPrintPayload = useCallback(() => setPrintPayload(null), []);
  const { companyId, appliedSourceId, lockedDestinationId, selectedIds, rows } = args;

  const create = async () => {
    if (!companyId || !userId) {
      toast.error('Authenticated company, branch, and user context are required');
      return;
    }
    const parcelIds = Array.from(selectedIds);
    const selectedParcels = rows.filter((row) => selectedIds.has(row.id));
    if (parcelIds.length === 0) {
      toast.error('Select at least one processed parcel');
      return;
    }
    if (!lockedDestinationId) {
      toast.error('Select parcels from one destination branch');
      return;
    }
    if (!appliedSourceId) {
      toast.error(
        args.isHeadOffice
          ? 'Select one agency branch before creating a consignment'
          : 'Authenticated branch context is required',
      );
      return;
    }
    if (lockedDestinationId === appliedSourceId) {
      toast.error('Consignment must be cross-agency. Source and destination cannot be the same.');
      return;
    }
    try {
      const created = await createConsignment({
        companyId,
        sourceId: appliedSourceId,
        destinationId: lockedDestinationId,
        consignmentDate: getTodayDateOnlyLocal(),
        createdBy: userId,
      }).unwrap();
      const added = await addConsignmentItems({ consignmentId: created.id, parcelIds }).unwrap();
      setPrintPayload({
        consignmentCode: created.code,
        destinationName:
          selectedParcels[0]?.destinationName ??
          args.branchNameById.get(lockedDestinationId) ??
          '-',
        items: selectedParcels,
      });
      toast.success(`Consignment ${created.code} created with ${added.added} parcel(s)`);
      await args.onCreated();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create consignment');
    }
  };

  return { create, isSubmitting: isCreating || isAddingItems, printPayload, clearPrintPayload };
}
