import { useCallback, useMemo, useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { type ParcelSearchRow, useListAssignedCallParcelsQuery } from '../api/parcel.api';
import { useParcelCallOutcome } from './use-parcel-call-outcome';
import { useParcelCallNotificationResend } from './use-parcel-call-notification-resend';
import { EMPTY_META } from '../components/parcel-super-search/constants';

const emptyRows: ParcelSearchRow[] = [];
const emptySelection: ReadonlySet<string> = new Set();

export function useParcelStatus() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const branchId = user?.branch?.id ?? null;
  const locationId = user?.location?.id ?? user?.locationId ?? null;

  const [searchInput, setSearchInput] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [paymentType, setPaymentType] = useState<'all' | 'paid' | 'to_be_paid' | 'partial'>('all');
  const [parcelStatus, setParcelStatus] = useState<number>();
  const [includeSavedOutcomes, setIncludeSavedOutcomes] = useState(false);
  const [selectedIds, setSelectedIds] = useState(emptySelection);
  const baseQuery = useMemo(
    () => ({
      page,
      pageSize,
      search: submittedSearch.trim().length > 0 ? submittedSearch.trim() : undefined,
    }),
    [page, pageSize, submittedSearch],
  );

  const arrivedQuery = useListAssignedCallParcelsQuery(
    {
      ...baseQuery,
      status: parcelStatus,
      includeSavedOutcomes,
      sessionScope: [user?.id, companyId, branchId, locationId],
      paymentType: paymentType === 'all' ? undefined : paymentType,
    },
    { skip: !companyId || !branchId },
  );

  const pageRows = arrivedQuery.currentData?.data ?? emptyRows;
  const rows = useMemo(
    () => [...new Map(pageRows.map((row) => [row.id, row])).values()],
    [pageRows],
  );
  const eligibleRows = useMemo(() => rows.filter((row) => !row.callCenterCalledAt), [rows]);
  const selectedRows = useMemo(
    () => eligibleRows.filter((row) => selectedIds.has(row.id)),
    [eligibleRows, selectedIds],
  );
  const onTogglePage = useCallback(
    (checked: boolean) =>
      setSelectedIds(checked ? new Set(eligibleRows.map((row) => row.id)) : emptySelection),
    [eligibleRows],
  );
  const onToggleSelection = useCallback((id: string, checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const hasPage = Boolean(arrivedQuery.currentData);
  const loading = arrivedQuery.isFetching && !hasPage;
  async function refreshQueues() {
    setSelectedIds(emptySelection);
    await arrivedQuery.refetch();
  }

  const handleTableRequestChange = useCallback(
    (request: { page?: number; pageSize?: number }) => {
      const nextPage = request.page ?? 1;
      const nextPageSize = request.pageSize ?? 20;
      if (nextPage === page && nextPageSize === pageSize) return;
      setSelectedIds(emptySelection);
      setPage(nextPage);
      setPageSize(nextPageSize);
    },
    [page, pageSize],
  );

  const single = useParcelCallOutcome(refreshQueues, setSelectedIds);
  const resend = useParcelCallNotificationResend();
  return {
    single,
    resend,
    tableProps: {
      rows,
      loading,
      isSaving: single.isSaving || resend.isSaving,
      companyId,
      branchId,
      searchInput,
      onSearchInputChange: setSearchInput,
      onSearchSubmit: () => {
        setSelectedIds(emptySelection);
        setPage(1);
        setSubmittedSearch(searchInput.trim());
      },
      selectedIds,
      selectedRows,
      eligibleCount: eligibleRows.length,
      onToggleSelection,
      onTogglePage,
      onOpenBulk: () => single.openBulk(selectedRows),
      onCallOutcome: single.open,
      onResendNotification: resend.open,
      includeSavedOutcomes,
      onIncludeSavedOutcomesChange: (value: boolean) => {
        setIncludeSavedOutcomes(value);
        setSelectedIds(emptySelection);
        setPage(1);
      },
      meta: arrivedQuery.currentData?.meta ?? { ...EMPTY_META, page, pageSize },
      onRequestChange: handleTableRequestChange,
      page,
      pageSize,
      onPageChange: (next: number) => handleTableRequestChange({ page: next, pageSize }),
      onPageSizeChange: (size: number) => handleTableRequestChange({ page: 1, pageSize: size }),
      refreshing: arrivedQuery.isFetching && hasPage,
      error: arrivedQuery.isError ? 'Parcels could not be loaded.' : null,
      onRetry: () => void arrivedQuery.refetch(),
      paymentType,
      parcelStatus,
      onParcelStatusChange: (value: number | undefined) => {
        setParcelStatus(value);
        setPage(1);
        setSelectedIds(emptySelection);
      },
      onPaymentTypeChange: (value: typeof paymentType) => {
        setPage(1);
        setPaymentType(value);
        setSelectedIds(emptySelection);
      },
    },
  };
}
