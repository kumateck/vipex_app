import { useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useServerTable } from '@/shared/datatable';
import {
  useApprovePurchaseRequestMutation,
  useListPurchaseRequestsQuery,
  useRejectPurchaseRequestMutation,
} from '../api/procurement.api';

const PENDING_ONLY = { pendingOnly: true } as const;

/** Submitted purchase requests waiting for approval (same server filter as before, now paged). */
export function useRequestApprovals() {
  const filters = useMemo(() => PENDING_ONLY, []);
  const table = useServerTable({ filters });
  const result = useListPurchaseRequestsQuery(table.request);
  const [approveRequest, { isLoading: approving }] = useApprovePurchaseRequestMutation();
  const [rejectRequest, { isLoading: rejecting }] = useRejectPurchaseRequestMutation();

  const approve = useCallback(
    async (id: string) => {
      try {
        await approveRequest({ id }).unwrap();
        toast.success('Request approved');
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Failed to approve request');
      }
    },
    [approveRequest],
  );

  const reject = useCallback(
    async (id: string, rejectionReason: string) => {
      try {
        await rejectRequest({ id, rejectionReason }).unwrap();
        toast.success('Request rejected');
        return true;
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Failed to reject request');
        return false;
      }
    },
    [rejectRequest],
  );

  return { table, result, approve, reject, busy: approving || rejecting, rejecting };
}
