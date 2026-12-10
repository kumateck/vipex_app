import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useListWarehouseOptionsQuery } from '@/features/warehouses';
import { ParcelInternalTransferStatus } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import {
  useAcknowledgeParcelInternalTransferMutation,
  useGetParcelInternalTransferDetailsQuery,
  useListParcelInternalTransfersQuery,
} from '../../api/parcel.api';

/** Pending internal transfers into this location or warehouse, the selected one, and acknowledge. */
export function useInternalTransferAck() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? '';
  const branchId = user?.branch?.id ?? '';
  const defaultLocationId = user?.location?.id ?? '';
  const canRead = user?.permissions?.includes(PermissionKeys.CanReadParcelInternalTransfers);
  const canAcknowledge = user?.permissions?.includes(
    PermissionKeys.CanAcknowledgeParcelInternalTransfers,
  );

  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [selectedTransferId, setSelectedTransferId] = useState('');

  const { data: warehouseOptions = [] } = useListWarehouseOptionsQuery(
    { companyId, branchId, activeOnly: true },
    { skip: !companyId || !branchId },
  );
  const queryArgs = useMemo(
    () => ({
      branchId,
      status: ParcelInternalTransferStatus.PENDING,
      destinationLocationId: defaultLocationId || undefined,
      destinationWarehouseId: !defaultLocationId && warehouseFilter ? warehouseFilter : undefined,
    }),
    [branchId, defaultLocationId, warehouseFilter],
  );
  const listQuery = useListParcelInternalTransfersQuery(queryArgs, {
    skip: !branchId || !canRead,
  });
  const { data: details, isFetching: isFetchingDetails } = useGetParcelInternalTransferDetailsQuery(
    selectedTransferId,
    { skip: !selectedTransferId },
  );
  const [acknowledgeTransfer, { isLoading: isAcknowledging }] =
    useAcknowledgeParcelInternalTransferMutation();

  const transfers = useMemo(() => listQuery.data ?? [], [listQuery.data]);
  const pendingParcelCount = useMemo(
    () => transfers.reduce((sum, transfer) => sum + transfer.itemCount, 0),
    [transfers],
  );
  const refetch = listQuery.refetch;

  const handleAcknowledge = useCallback(async () => {
    if (!selectedTransferId) {
      toast.error('Select a transfer first');
      return;
    }
    try {
      await acknowledgeTransfer({ id: selectedTransferId }).unwrap();
      toast.success('Transfer acknowledged');
      setSelectedTransferId('');
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to acknowledge transfer');
    }
  }, [acknowledgeTransfer, refetch, selectedTransferId]);

  return {
    canRead,
    canAcknowledge,
    hasDefaultLocation: Boolean(defaultLocationId),
    warehouseFilter,
    setWarehouseFilter,
    warehouseOptions,
    transfers,
    pendingParcelCount,
    listQuery,
    selectedTransferId,
    setSelectedTransferId,
    details,
    isFetchingDetails,
    isAcknowledging,
    handleAcknowledge,
  };
}
