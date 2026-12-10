import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ParcelInternalTransferStatus } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import {
  useCancelParcelInternalTransferMutation,
  useGetParcelInternalTransferDetailsQuery,
  useListParcelInternalTransfersQuery,
} from '../../api/parcel.api';

/** Branch transfer history, status counts, slip preview and cancelling a pending transfer. */
export function useInternalTransfersHistory() {
  const user = useAuthStore((state) => state.user);
  const branchId = user?.branch?.id ?? '';
  const canRead = user?.permissions?.includes(PermissionKeys.CanReadParcelInternalTransfers);
  const canCancel = user?.permissions?.includes(PermissionKeys.CanCancelParcelInternalTransfers);

  const [cancelReason, setCancelReason] = useState('');
  const [cancelTransferId, setCancelTransferId] = useState('');
  const [selectedTransferId, setSelectedTransferId] = useState('');

  const listQuery = useListParcelInternalTransfersQuery(
    { branchId },
    { skip: !branchId || !canRead },
  );
  const { data: details, isFetching: isFetchingDetails } = useGetParcelInternalTransferDetailsQuery(
    selectedTransferId,
    { skip: !selectedTransferId },
  );
  const [cancelTransfer, { isLoading: isCancelling }] = useCancelParcelInternalTransferMutation();

  const transfers = useMemo(() => listQuery.data ?? [], [listQuery.data]);
  const counts = useMemo(() => {
    const count = (status: number) =>
      transfers.filter((transfer) => transfer.status === status).length;
    return {
      pending: count(ParcelInternalTransferStatus.PENDING),
      acknowledged: count(ParcelInternalTransferStatus.ACKNOWLEDGED),
      cancelled: count(ParcelInternalTransferStatus.CANCELLED),
    };
  }, [transfers]);
  const refetch = listQuery.refetch;

  const handleCancelTransfer = useCallback(async () => {
    if (!cancelTransferId || !cancelReason.trim()) {
      toast.error('Provide a cancel reason');
      return;
    }
    try {
      await cancelTransfer({ id: cancelTransferId, cancelReason: cancelReason.trim() }).unwrap();
      toast.success('Transfer cancelled');
      setCancelTransferId('');
      setCancelReason('');
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to cancel transfer');
    }
  }, [cancelReason, cancelTransfer, cancelTransferId, refetch]);

  return {
    canRead,
    canCancel: Boolean(canCancel),
    transfers,
    counts,
    listQuery,
    selectedTransferId,
    setSelectedTransferId,
    details,
    isFetchingDetails,
    cancel: {
      transferId: cancelTransferId,
      setTransferId: setCancelTransferId,
      reason: cancelReason,
      setReason: setCancelReason,
      isCancelling,
      submit: handleCancelTransfer,
    },
  };
}
