import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useServerTable } from '@/shared/datatable';
import {
  useApproveProcurementDemandMutation,
  useListProcurementDemandsQuery,
  useRejectProcurementDemandMutation,
} from '../api/procurement.api';

export type DemandApprovalTab = '0' | '1';

/**
 * Demands waiting for a decision. The status tab (Open or Consolidated) filters on the server, so
 * paging counts are right; previously the page filtered each server page in the browser.
 */
export function useDemandApprovals() {
  const [tab, setTab] = useState<DemandApprovalTab>('0');
  const filters = useMemo(() => ({ status: Number(tab) }), [tab]);
  const table = useServerTable({ filters });
  const result = useListProcurementDemandsQuery(table.request);
  const [approveDemand, { isLoading: approving }] = useApproveProcurementDemandMutation();
  const [rejectDemand, { isLoading: rejecting }] = useRejectProcurementDemandMutation();

  const approve = useCallback(
    async (id: string) => {
      try {
        await approveDemand({ id }).unwrap();
        toast.success('Demand approved');
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Failed to approve demand');
      }
    },
    [approveDemand],
  );

  /** Resolves true when rejected, so the reason dialog can close. */
  const reject = useCallback(
    async (id: string, rejectionReason: string) => {
      try {
        await rejectDemand({ id, rejectionReason }).unwrap();
        toast.success('Demand rejected');
        return true;
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Failed to reject demand');
        return false;
      }
    },
    [rejectDemand],
  );

  return { tab, setTab, table, result, approve, reject, busy: approving || rejecting, rejecting };
}
