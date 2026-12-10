import { useHomeDeliveryPickup } from '../../home-delivery-pickup';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useServerTable } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import type { ParcelSearchRow } from '../../api/parcel.api';
import {
  useListReturnedRiderParcelsQuery,
  useListReturnRedispatchRidersQuery,
  useRedispatchRiderReturnMutation,
  useRedispatchRiderReturnsBulkMutation,
} from '../services';

export function useReturnedRiderParcels() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id;
  const branchId = user?.branch?.id;
  const table = useServerTable({ pageSize: 20, searchMode: 'submit' });
  const [riderUserId, setRiderUserId] = useState('');
  const [busyParcelId, setBusyParcelId] = useState<string | null>(null);
  const [selectedParcelIds, setSelectedParcelIds] = useState<string[]>([]);
  const list = useListReturnedRiderParcelsQuery(
    { page: table.page, pageSize: table.pageSize, search: table.request.search },
    { skip: !companyId || !branchId },
  );
  const { data: riders = [] } = useListReturnRedispatchRidersQuery(undefined, {
    skip: !companyId || !branchId,
  });
  const [dispatch] = useRedispatchRiderReturnMutation();
  const [dispatchBulk, { isLoading: isBulkRedispatching }] =
    useRedispatchRiderReturnsBulkMutation();
  const { onReturnToPickup } = useHomeDeliveryPickup();

  const rows = useMemo(() => list.data?.data ?? [], [list.data]);
  const selectedRows = useMemo(
    () => rows.filter((row) => selectedParcelIds.includes(row.id)),
    [rows, selectedParcelIds],
  );

  function dropSelection(parcelId: string) {
    setSelectedParcelIds((current) => current.filter((id) => id !== parcelId));
  }

  async function reprocess(row: ParcelSearchRow, action: 'pickup' | 'redispatch') {
    if (action === 'redispatch' && !riderUserId) {
      toast.error('Select a rider before redispatching');
      return;
    }
    setBusyParcelId(row.id);
    try {
      if (action === 'pickup') {
        if (!(await onReturnToPickup(row))) return;
      } else {
        await dispatch({ parcelId: row.id, riderUserId }).unwrap();
        toast.success('Parcel redispatched to rider');
      }
      dropSelection(row.id);
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to reprocess parcel');
    } finally {
      setBusyParcelId(null);
    }
  }

  async function bulkRedispatch() {
    if (isBulkRedispatching || selectedRows.length === 0) return;
    if (!riderUserId) {
      toast.error('Select a rider before redispatching');
      return;
    }
    try {
      const result = await dispatchBulk({
        parcelIds: selectedRows.map((row) => row.id),
        riderUserId,
      }).unwrap();
      const succeeded = result.succeeded.length;
      const failed = result.failed;
      if (failed.length === 0) {
        toast.success(`Redispatched ${succeeded} parcel(s) to rider`);
      } else if (succeeded === 0) {
        toast.error(failed[0]?.message || 'Failed to redispatch parcels');
      } else {
        toast.warning(
          `Redispatched ${succeeded} of ${succeeded + failed.length} parcel(s); ${failed.length} failed`,
        );
      }
      setSelectedParcelIds(failed.map((item) => item.parcelId));
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to redispatch parcels');
    }
  }

  return {
    rows,
    /** RTK result for `serverListProps`. */
    list,
    /** Paging and submit search; a new page or search clears the selection, as before. */
    table: {
      ...table,
      setSearch: (value: string) => {
        if (!value.trim()) setSelectedParcelIds([]);
        table.setSearch(value);
      },
      submitSearch: () => {
        setSelectedParcelIds([]);
        table.submitSearch();
      },
      onPageChange: (nextPage: number) => {
        setSelectedParcelIds([]);
        table.onPageChange(nextPage);
      },
      onPageSizeChange: (size: number) => {
        setSelectedParcelIds([]);
        table.onPageSizeChange(size);
      },
    },
    riders,
    riderUserId,
    setRiderUserId,
    busyParcelId,
    reprocess,
    selectedParcelIds,
    setSelectedParcelIds,
    clearSelection: () => setSelectedParcelIds([]),
    bulkRedispatch,
    isBulkRedispatching,
  };
}
