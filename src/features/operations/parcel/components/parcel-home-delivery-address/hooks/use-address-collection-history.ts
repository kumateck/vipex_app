import { useCallback, useState } from 'react';
import { format } from 'date-fns';
import { useAuthStore } from '@/stores/auth-store';
import type { PaginationRequestDto } from '@/server/types/pagination.types';
import { useListCollectedAddressesQuery } from '../../../api/parcel.api';
import { EMPTY_META } from '../../../home-delivery-pickup/utils';

export function useAddressCollectionHistory() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id;
  const branchId = user?.branch?.id;
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState({
    page: 1,
    pageSize: EMPTY_META.pageSize,
    search: '',
    date: undefined as Date | undefined,
  });
  const { page, pageSize, search, date } = query;
  const list = useListCollectedAddressesQuery(
    {
      page,
      pageSize,
      search: search || undefined,
      collectedDate: date ? format(date, 'yyyy-MM-dd') : undefined,
      sessionScope: [user?.id, companyId, branchId],
    },
    { skip: !companyId || !branchId },
  );

  const onSearch = () =>
    setQuery((current) => ({ ...current, page: 1, search: searchInput.trim() }));
  const onDateChange = (date: Date | undefined) =>
    setQuery((current) => ({ ...current, page: 1, date }));
  const onPageChange = useCallback(({ page, pageSize }: PaginationRequestDto) => {
    setQuery((current) => {
      const nextPage = page ?? current.page;
      const nextSize = pageSize ?? current.pageSize;
      return nextPage === current.page && nextSize === current.pageSize
        ? current
        : { ...current, page: nextPage, pageSize: nextSize };
    });
  }, []);

  return {
    searchInput,
    setSearchInput,
    date,
    onSearch,
    onDateChange,
    onPageChange,
    data: list.currentData?.data,
    meta: list.currentData?.meta ?? { ...EMPTY_META, page, pageSize },
    isFetching: list.isFetching,
    isError: list.isError,
    refetch: list.refetch,
  };
}
