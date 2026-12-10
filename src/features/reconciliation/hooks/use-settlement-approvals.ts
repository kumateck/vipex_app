import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useServerTable } from '@/shared/datatable';
import {
  useApproveBankSettlementMutation,
  useListBankSettlementsQuery,
  useRejectBankSettlementMutation,
  type BankSettlement,
} from '../api/reconciliation.api';

const PENDING = { pendingOnly: true } as const;

/** Bank settlements pending approval: approve after a confirmation, or reject with a reason. */
export function useSettlementApprovals() {
  const table = useServerTable({ filters: PENDING });
  const result = useListBankSettlementsQuery(table.request);
  const [approve, { isLoading: approving }] = useApproveBankSettlementMutation();
  const [reject, { isLoading: rejecting }] = useRejectBankSettlementMutation();
  const [toApprove, setToApprove] = useState<BankSettlement | null>(null);
  const [toReject, setToReject] = useState<BankSettlement | null>(null);

  const confirmApprove = useCallback(async () => {
    if (!toApprove) return;
    const row = toApprove;
    setToApprove(null);
    try {
      await approve({ id: row.id }).unwrap();
      toast.success('Bank settlement approved');
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to approve bank settlement');
    }
  }, [approve, toApprove]);

  /** For ReasonDialog: `true` closes it. The reason is required, as before. */
  const confirmReject = useCallback(
    async (reason: string) => {
      if (!toReject) return true;
      try {
        await reject({ id: toReject.id, rejectionReason: reason }).unwrap();
        toast.success('Bank settlement rejected');
        setToReject(null);
        return true;
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Failed to reject bank settlement');
        return false;
      }
    },
    [reject, toReject],
  );

  return {
    table,
    result,
    busy: approving || rejecting,
    rejecting,
    toApprove,
    toReject,
    askApprove: setToApprove,
    askReject: setToReject,
    confirmApprove,
    confirmReject,
  };
}
