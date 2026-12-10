import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useServerTable } from '@/shared/datatable';
import {
  useApproveReconciliationSessionMutation,
  useFinalizeReconciliationSessionMutation,
  useListReconciliationSessionsQuery,
  type ReconciliationSession,
} from '../api/reconciliation.api';

export type SessionAction = 'approve' | 'finalize';

const PENDING = { pendingOnly: true } as const;

/** Sessions waiting for approval (Draft) or finalising (Confirmed), each confirmed first. */
export function useSessionApprovals() {
  const table = useServerTable({ filters: PENDING });
  const result = useListReconciliationSessionsQuery(table.request);
  const [approve, { isLoading: approving }] = useApproveReconciliationSessionMutation();
  const [finalize, { isLoading: finalizing }] = useFinalizeReconciliationSessionMutation();
  const [pending, setPending] = useState<{
    action: SessionAction;
    row: ReconciliationSession;
  } | null>(null);

  const request = useCallback(
    (action: SessionAction, row: ReconciliationSession) => setPending({ action, row }),
    [],
  );
  const cancel = useCallback(() => setPending(null), []);

  // Same calls and messages as before; only the confirmation step is new.
  const confirm = useCallback(async () => {
    if (!pending) return;
    const { action, row } = pending;
    setPending(null);
    try {
      if (action === 'approve') {
        await approve({ id: row.id }).unwrap();
        toast.success('Session approved');
      } else {
        await finalize({ id: row.id }).unwrap();
        toast.success('Session finalized');
      }
    } catch (error) {
      toast.error(
        getErrorMessage(error, '') ||
          (action === 'approve' ? 'Failed to approve session' : 'Failed to finalize session'),
      );
    }
  }, [approve, finalize, pending]);

  const busy = approving || finalizing;
  return { table, result, busy, pending, request, cancel, confirm };
}
