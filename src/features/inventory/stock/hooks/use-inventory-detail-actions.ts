import { useCallback } from 'react';
import { toast } from 'sonner';
import { InventoryReplenishmentProposalStatus } from '@/db/schemas/enums';
import {
  useDecideReplenishmentProposalMutation,
  useScanInventoryTaskMutation,
} from '@/features/inventory/api';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';

const DECISION_MESSAGE: Record<number, string> = {
  [InventoryReplenishmentProposalStatus.SUBMITTED]: 'Proposal submitted',
  [InventoryReplenishmentProposalStatus.APPROVED]: 'Proposal approved',
  [InventoryReplenishmentProposalStatus.REJECTED]: 'Proposal rejected',
};

/** Submit (1), Approve (2) or Reject (3) a proposal: same call as before, now with feedback. */
export function useProposalDecision(id: string) {
  const [decide, { isLoading }] = useDecideReplenishmentProposalMutation();
  const run = useCallback(
    async (status: number) => {
      try {
        await decide({ id, status }).unwrap();
        toast.success(DECISION_MESSAGE[status] ?? 'Proposal updated');
      } catch (error) {
        toast.error(getErrorMessage(error, 'The proposal could not be updated'));
      }
    },
    [decide, id],
  );
  return { decide: run, deciding: isLoading };
}

/** Records a task scan: same call as before; resolves true on success so the form can clear. */
export function useTaskScan(taskId: string) {
  const [scanTask, { isLoading }] = useScanInventoryTaskMutation();
  const scan = useCallback(
    async (scanCode: string, quantity: string) => {
      try {
        await scanTask({ taskId, body: { scanCode, quantity } }).unwrap();
        toast.success('Scan recorded');
        return true;
      } catch (error) {
        toast.error(getErrorMessage(error, 'The scan could not be recorded'));
        return false;
      }
    },
    [scanTask, taskId],
  );
  return { scan, scanning: isLoading };
}
