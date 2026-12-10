import { useCallback, useState } from 'react';
import { useServerTable } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useListParcelStorageClearancesQuery } from '../services';
import type {
  ParcelStorageClearanceRow,
  StorageClearanceMode,
  StorageClearanceAction,
} from '../types';
const APPROVAL_STATUSES = [0];
const FINANCE_STATUSES = [1];
/** Storage clearance requests for one mode (history, approvals, execution), paged and searchable. */
export function useStorageClearanceList(mode: StorageClearanceMode) {
  const user = useAuthStore((state) => state.user);
  const [status, setStatus] = useState('all');
  const [detailRow, setDetailRow] = useState<ParcelStorageClearanceRow | null>(null);
  const [resubmitRow, setResubmitRow] = useState<ParcelStorageClearanceRow | null>(null);
  const [action, setAction] = useState<{
    row: ParcelStorageClearanceRow;
    mode: StorageClearanceAction;
  } | null>(null);
  const [completedIds, setCompletedIds] = useState<ReadonlySet<string>>(() => new Set());
  const completeAction = useCallback(() => {
    setAction((current) => {
      if (current) setCompletedIds((ids) => new Set(ids).add(current.row.id));
      return null;
    });
  }, []);
  const statuses =
    mode === 'approvals'
      ? APPROVAL_STATUSES
      : mode === 'execution'
        ? FINANCE_STATUSES
        : status === 'all'
          ? undefined
          : [Number(status)];
  // Not the heavy parcel search: the list searches shortly after typing stops. A new mode or
  // status filter returns to page 1.
  const table = useServerTable({ resetKey: `${mode}|${statuses?.join(',') ?? ''}` });
  const result = useListParcelStorageClearancesQuery(
    {
      page: table.page,
      pageSize: table.pageSize,
      search: table.request.search,
      filters: { statuses },
    },
    { skip: !user?.company?.id },
  );
  const canRequest =
    user?.permissions.includes(PermissionKeys.CanRequestParcelStorageClearance) ?? false;
  return {
    user,
    table,
    status,
    detailRow,
    resubmitRow,
    action,
    canRequest,
    result,
    setStatus,
    showDetails: setDetailRow,
    closeDetails: () => setDetailRow(null),
    review: (row: ParcelStorageClearanceRow) => {
      if (canRequest && row.requestedBy === user?.id) setResubmitRow(row);
    },
    closeReview: () => setResubmitRow(null),
    openAction: (row: ParcelStorageClearanceRow, actionMode: StorageClearanceAction) =>
      setAction({ row, mode: actionMode }),
    closeAction: () => setAction(null),
    completeAction,
    completedIds,
  };
}
