import { useCallback, useMemo, useState } from 'react';
import { InventoryApprovalStatus } from '@/db/schemas/enums';
import {
  useDecideInventoryApprovalRequestMutation,
  useEscalateOverdueInventoryApprovalRequestsMutation,
  useListInventoryApprovalRequestsQuery,
} from '@/features/inventory/api';
import { useClientSearch } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import type { InventoryApprovalRequest } from '../types/inventory-stock.types';
import { APPROVAL_ENTITY, labelOf } from '../utils/inventory-status-labels';

export const ALL_STATUSES = 'all';

/** Approval requests with the server status filter, decisions and overdue escalation (unchanged calls). */
export function useInventoryApprovalRequests() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const [status, setStatus] = useState(ALL_STATUSES);
  const query = useListInventoryApprovalRequestsQuery(
    { companyId: companyId ?? '', status: status === ALL_STATUSES ? undefined : Number(status) },
    { skip: !companyId },
  );
  const [decide, { isLoading: isDeciding }] = useDecideInventoryApprovalRequestMutation();
  const [escalate, { isLoading: isEscalating }] =
    useEscalateOverdueInventoryApprovalRequestsMutation();

  const toText = useCallback(
    (row: InventoryApprovalRequest) =>
      `${labelOf(APPROVAL_ENTITY, row.entityType)} ${row.entityId} ${row.amount}`,
    [],
  );
  const all = useMemo(() => query.data ?? [], [query.data]);
  const search = useClientSearch(all, toText);

  const approve = useCallback(
    (id: string) => void decide({ id, body: { status: InventoryApprovalStatus.APPROVED } }),
    [decide],
  );
  const reject = useCallback(
    (id: string) => void decide({ id, body: { status: InventoryApprovalStatus.REJECTED } }),
    [decide],
  );
  const escalateOverdue = useCallback(() => {
    if (companyId) void escalate({ companyId });
  }, [companyId, escalate]);

  return {
    query,
    search,
    status,
    setStatus,
    filtered: search.searching || status !== ALL_STATUSES,
    reset: () => {
      search.setSearch('');
      setStatus(ALL_STATUSES);
    },
    approve,
    reject,
    isDeciding,
    escalateOverdue,
    canEscalate: Boolean(companyId) && !isEscalating,
  };
}
