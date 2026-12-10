import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback } from 'react';
import { toast } from 'sonner';
import { useServerTable } from '@/shared/datatable';
import {
  useApproveFleetFuelLogMutation,
  useListFleetFuelLogsQuery,
  useRejectFleetFuelLogMutation,
} from '../api/fleet-transport.api';

const PENDING_ONLY = { pendingOnly: true };

/** Pending fuel logs (`pendingOnly` filter, as before) with approve and reject-with-reason. */
export function useFleetFuelLogApprovals() {
  const table = useServerTable({ filters: PENDING_ONLY });
  const result = useListFleetFuelLogsQuery(table.request);
  const [approveLog, { isLoading: approving }] = useApproveFleetFuelLogMutation();
  const [rejectLog, { isLoading: rejecting }] = useRejectFleetFuelLogMutation();

  const approve = useCallback(
    async (id: string) => {
      try {
        await approveLog({ id }).unwrap();
        toast.success('Fuel log approved');
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to approve fuel log');
      }
    },
    [approveLog],
  );

  /** Resolves true when rejected, so the reason dialog can close. */
  const reject = useCallback(
    async (id: string, reason: string) => {
      try {
        await rejectLog({ id, rejectionReason: reason.trim() }).unwrap();
        toast.success('Fuel log rejected');
        return true;
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || 'Failed to reject fuel log');
        return false;
      }
    },
    [rejectLog],
  );

  return { table, result, approve, reject, approving, rejecting, busy: approving || rejecting };
}
