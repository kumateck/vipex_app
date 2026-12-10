import { useCallback, useMemo, useState } from 'react';
import { InventoryTaskStatus } from '@/db/schemas/enums';
import {
  useListInventoryTasksQuery,
  useUpdateInventoryTaskStatusMutation,
} from '@/features/inventory/api';
import { useAuthStore } from '@/stores/auth-store';
import type { InventoryTask } from '../types/inventory-stock.types';
import { taskStatus, taskTypeLabel } from '../utils/inventory-task-labels';

export const ALL_STATUSES = 'all';

/** Inventory tasks for the company, with client-side search and status filter. */
export function useInventoryTasksList() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const query = useListInventoryTasksQuery({ companyId: companyId ?? '' }, { skip: !companyId });
  const [updateStatus, { isLoading: isUpdating }] = useUpdateInventoryTaskStatusMutation();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>(ALL_STATUSES);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (query.data ?? []).filter((task: InventoryTask) => {
      if (status !== ALL_STATUSES && String(task.status) !== status) return false;
      if (!term) return true;
      return [task.id, taskTypeLabel(task.taskType), taskStatus(task.status).label]
        .join(' ')
        .toLowerCase()
        .includes(term);
    });
  }, [query.data, search, status]);

  // Same status changes as before: Start = IN_PROGRESS (1), Complete = COMPLETED (2).
  const start = useCallback(
    (id: string) => void updateStatus({ id, status: InventoryTaskStatus.IN_PROGRESS }),
    [updateStatus],
  );
  const complete = useCallback(
    (id: string) => void updateStatus({ id, status: InventoryTaskStatus.COMPLETED }),
    [updateStatus],
  );
  const resetFilters = useCallback(() => {
    setSearch('');
    setStatus(ALL_STATUSES);
  }, []);

  return {
    rows,
    total: query.data?.length ?? 0,
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    retry: query.refetch,
    isUpdating,
    start,
    complete,
    search,
    setSearch,
    status,
    setStatus,
    filtered: search.trim() !== '' || status !== ALL_STATUSES,
    resetFilters,
  };
}
