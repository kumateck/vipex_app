import { useCallback, useState } from 'react';
import type { ParcelRow } from '../shelf-picker-update-types';
import { useListShelfPickerParcelsQuery } from '../services';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

type TableQuery = { page?: number; pageSize?: number; search?: string };
const EMPTY_ROWS: ParcelRow[] = [];

export function useShelfPickerTable(
  scope: { companyId: string; branchId: string; userId: string },
  enabled: boolean,
) {
  const [query, setQuery] = useState({ page: 1, pageSize: DEFAULT_PAGE_SIZE, search: '' });
  const [searchInput, setSearchInput] = useState('');
  // undefined = All (the default tab); true = Paid; false = To Be Paid.
  const [senderPaid, setSenderPaid] = useState<boolean | undefined>(undefined);
  const { page, pageSize, search } = query;
  const { currentData, isFetching, refetch } = useListShelfPickerParcelsQuery(
    { ...scope, page, pageSize, search: search || undefined, senderPaid },
    { skip: !enabled, refetchOnMountOrArgChange: true, refetchOnReconnect: false },
  );
  const refresh = useCallback(() => {
    if (enabled) return refetch();
  }, [enabled, refetch]);

  const onRequestChange = useCallback(({ page, pageSize }: TableQuery) => {
    setQuery((prev) => {
      const nextPage = page ?? prev.page;
      const nextPageSize = pageSize ?? prev.pageSize;
      if (prev.page === nextPage && prev.pageSize === nextPageSize) return prev;
      return { ...prev, page: nextPage, pageSize: nextPageSize };
    });
  }, []);

  const handleSearchSubmit = () => {
    const nextSearch = searchInput.trim();
    if (page === 1 && search === nextSearch) {
      void refresh();
      return;
    }
    setQuery((prev) => ({ ...prev, page: 1, search: nextSearch }));
  };

  const changePaymentTab = (next: boolean | undefined) => {
    setQuery((prev) => ({ ...prev, page: 1 }));
    setSenderPaid(next);
  };

  return {
    refresh,
    senderPaid,
    changePaymentTab,
    // A submitted search reads every awaiting-pickup parcel, so it is not refreshed live.
    isSearching: Boolean(search),
    isPickupQueueEnabled: currentData?.usePickupQueue === true,
    rows: currentData?.data ?? EMPTY_ROWS,
    meta: currentData?.meta ?? {
      page,
      pageSize,
      totalRecords: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: page > 1,
    },
    isLoading: isFetching && !currentData,
    searchInput,
    setSearchInput,
    page,
    pageSize,
    totalRows: currentData?.meta?.totalRecords ?? 0,
    onPageChange: (next: number) => onRequestChange({ page: next }),
    onPageSizeChange: (size: number) => onRequestChange({ page: 1, pageSize: size }),
    isRefreshing: isFetching && Boolean(currentData),
    handleSearchSubmit,
  };
}
