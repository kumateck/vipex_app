import { useMemo, useState } from 'react';
import { useServerTable } from '@/shared/datatable';
import type { ServerListQuery } from '@/services/rtk-query';
import {
  type ProcessedParcel,
  useListProcessedParcelsForConsignmentQuery,
} from '../../api/parcel.api';
import { CONSIGNMENT_PAGE_SIZE } from './processed-consignment-utils';

type Filters = {
  companyId?: string | null;
  sourceId?: string | null;
  locationId?: string | null;
  destinationId?: string | null;
  status?: number | null;
};

const NEWEST_FIRST = [{ id: 'createdAt', desc: true }];
const EMPTY_ROWS: ProcessedParcel[] = [];

/**
 * Processed parcels for the chosen filters, newest first. Nothing loads until Load Data; a filter
 * change waits for Load Data again. The search runs on Enter / Search only (parcel search pool).
 */
export function useProcessedConsignmentList(companyId: string | null, filters: Filters) {
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadCount, setLoadCount] = useState(0);
  const table = useServerTable({
    pageSize: CONSIGNMENT_PAGE_SIZE,
    sorting: NEWEST_FIRST,
    resetKey: String(loadCount),
    searchMode: 'submit',
  });
  const query = useMemo<ServerListQuery<Filters>>(
    () => ({
      page: table.page,
      pageSize: table.pageSize,
      search: table.request.search,
      sort: table.request.sort,
      filters,
    }),
    [filters, table.page, table.pageSize, table.request.search, table.request.sort],
  );
  const listQuery = useListProcessedParcelsForConsignmentQuery(query, {
    skip: !companyId || !hasLoaded,
  });
  const rows = hasLoaded ? (listQuery.data?.data ?? EMPTY_ROWS) : EMPTY_ROWS;

  return {
    table,
    listQuery,
    rows,
    hasLoaded,
    /** Load Data: ask for page 1 with the current filters. */
    load: () => {
      setLoadCount((count) => count + 1);
      setHasLoaded(true);
    },
    unload: () => setHasLoaded(false),
    refetch: listQuery.refetch,
  };
}
