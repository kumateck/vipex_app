import { useMemo, useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { useListAssignedCallParcelsQuery } from '../api/parcel.api';
import { useParcelCallOutcome } from './use-parcel-call-outcome';
import { useParcelCallNotificationResend } from './use-parcel-call-notification-resend';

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
  const [includeSavedOutcomes, setIncludeSavedOutcomes] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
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
      includeSavedOutcomes,
      sessionScope: [user?.id, companyId, branchId, locationId],
      paymentType: paymentType === 'all' ? undefined : paymentType,
    },
    { skip: !companyId || !branchId },
  );

  const rows = arrivedQuery.currentData?.data ?? [];

  const loading = arrivedQuery.isFetching;
  async function refreshQueues() {
    setSelectedIds(new Set());
    await arrivedQuery.refetch();
  }

  const handleTableRequestChange = (request: { page?: number; pageSize?: number }) => {
    setSelectedIds(new Set());
    setPage(request.page ?? 1);
    setPageSize(request.pageSize ?? 20);
  };

  const single = useParcelCallOutcome(refreshQueues);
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
        setSelectedIds(new Set());
        setPage(1);
        setSubmittedSearch(searchInput.trim());
      },
      selectedIds,
      onToggleSelection: (id: string, checked: boolean) =>
        setSelectedIds((current) => {
          const next = new Set(current);
          if (checked) next.add(id);
          else next.delete(id);
          return next;
        }),
      onOpenBulk: () =>
        single.openBulk(rows.filter((row) => selectedIds.has(row.id) && !row.callCenterCalledAt)),
      onCallOutcome: single.open,
      onResendNotification: resend.open,
      includeSavedOutcomes,
      onIncludeSavedOutcomesChange: (value: boolean) => {
        setIncludeSavedOutcomes(value);
        setSelectedIds(new Set());
        setPage(1);
      },
      meta: arrivedQuery.currentData?.meta,
      onRequestChange: handleTableRequestChange,
      paymentType,
      onPaymentTypeChange: (value: typeof paymentType) => {
        setPage(1);
        setPaymentType(value);
        setSelectedIds(new Set());
      },
    },
  };
}
