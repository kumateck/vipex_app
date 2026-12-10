import { useCallback } from 'react';
import type { ProcessedParcel } from '../../api/parcel.api';
import { useConsignmentSelection } from './use-consignment-selection';
import { useCreateConsignment } from './use-create-consignment';
import { useProcessedConsignmentFilters } from './use-processed-consignment-filters';
import { useProcessedConsignmentList } from './use-processed-consignment-list';
import { useProcessedParcelEdit } from './use-processed-parcel-edit';
import { useProcessedParcelReprint } from './use-processed-parcel-reprint';

/** Everything the Processed Parcels for Consignment page needs, wired together. */
export function useProcessedConsignmentWorkflow() {
  // Handlers below run on user events, after every hook in this function has been called.
  const handleFilterChange = () => {
    list.unload();
    selection.reset();
  };
  const filters = useProcessedConsignmentFilters(handleFilterChange);
  const list = useProcessedConsignmentList(filters.companyId, filters.serverFilters);
  const selection = useConsignmentSelection(list.rows);
  const { refetch } = list;
  const { reset } = selection;

  const reprint = useProcessedParcelReprint(filters.branchNameById);
  const edit = useProcessedParcelEdit({
    companyId: filters.companyId,
    appliedSourceId: filters.appliedSourceId,
    agencyBranchOptions: filters.agencyBranchOptions,
    onSaved: refetch,
  });
  const onCreated = useCallback(async () => {
    reset();
    await refetch();
  }, [refetch, reset]);
  const consignment = useCreateConsignment({
    companyId: filters.companyId,
    isHeadOffice: filters.isHeadOffice,
    appliedSourceId: filters.appliedSourceId,
    branchNameById: filters.branchNameById,
    rows: list.rows,
    selectedIds: selection.selectedIds,
    lockedDestinationId: selection.lockedDestinationId,
    onCreated,
  });
  const queueReprint = useCallback(
    (parcel: ProcessedParcel, kind: 'sticker' | 'invoice', copies?: number) =>
      void reprint.queue(parcel, kind, copies),
    [reprint.queue],
  );

  return {
    filters,
    list,
    selection,
    reprint,
    queueReprint,
    edit,
    consignment,
    load: () => {
      list.load();
      reset();
    },
  };
}
