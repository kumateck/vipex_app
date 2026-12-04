import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage, getResponseError } from '@/lib/TheAduseiErrorResponse';
import type { PaginationMeta } from '@/server/types/pagination.types';
import type { ParcelRow } from './shelf-picker-update-types';

export type ShelfPickerListResponse = {
  data: ParcelRow[];
  meta: PaginationMeta;
  usePickupQueue?: boolean;
};

type ListArgs = {
  accessToken: string | null | undefined;
  companyId: string;
  branchId: string;
  page: number;
  pageSize: number;
  search?: string;
};

const EMPTY_LIST: ShelfPickerListResponse = {
  data: [],
  meta: {
    totalRecords: 0,
    totalPages: 0,
    page: 1,
    pageSize: 20,
    hasNextPage: false,
    hasPreviousPage: false,
  },
};

/**
 * Loads the shelf picker list. The skeleton shows only until the current page and search have
 * loaded once; live refreshes update the rows in place, and older responses never overwrite newer.
 */
export function useShelfPickerList({
  accessToken,
  companyId,
  branchId,
  page,
  pageSize,
  search,
}: ListArgs) {
  const [listData, setListData] = useState<ShelfPickerListResponse>(EMPTY_LIST);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const latestRequest = useRef(0);
  const key = JSON.stringify([companyId, branchId, page, pageSize, search ?? '']);

  const fetchData = useCallback(async () => {
    if (!companyId || !branchId || !accessToken) return;
    const requestId = ++latestRequest.current;
    setIsFetching(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        ...(search && { search }),
      });
      const response = await fetch(`/v1/shipments/parcels/shelf-picker?${params}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) {
        throw await getResponseError(response, 'Failed to fetch shelf picker parcels');
      }
      const body = (await response.json()) as ShelfPickerListResponse;
      if (requestId !== latestRequest.current) return;
      setListData(body);
      setLoadedKey(key);
    } catch (error) {
      if (requestId !== latestRequest.current) return;
      toast.error(getErrorMessage(error, 'Failed to fetch shelf picker data'));
      setLoadedKey(key);
    } finally {
      if (requestId === latestRequest.current) setIsFetching(false);
    }
  }, [accessToken, branchId, companyId, key, page, pageSize, search]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return {
    listData,
    isLoading: isFetching && loadedKey !== key,
    isFetching,
    fetchData,
  };
}
