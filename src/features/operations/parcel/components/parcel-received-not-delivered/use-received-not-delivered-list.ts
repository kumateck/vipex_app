import { useMemo, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import type { ServerListQuery } from '@/services/rtk-query';
import { useServerTable } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import { useSearchParcelsQuery, type ParcelSearchFilters } from '../../api/parcel.api';
import { receivedRangeParams } from '../../utils/received-date-range';
import { RECEIVED_NOT_DELIVERED_SORT, RECEIVED_NOT_DELIVERED_STATUSES } from './constants';

/** Filters sent for the list and for the full printout: this branch, received range, status. */
export function receivedNotDeliveredFilters(input: {
  companyId: string | null;
  branchId: string | null;
  status?: number;
  range?: DateRange;
}): ParcelSearchFilters {
  return {
    companyId: input.companyId,
    destinationId: input.branchId,
    statuses: input.status === undefined ? [...RECEIVED_NOT_DELIVERED_STATUSES] : [input.status],
    ...receivedRangeParams(input.range),
  };
}

/** Parcels received at this branch and not yet delivered. Search is sent on Enter / Search only. */
export function useReceivedNotDeliveredList() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const branchId = user?.branch?.id ?? null;
  const [status, setStatus] = useState<number>();
  const [range, setRange] = useState<DateRange>();
  const filters = useMemo(
    () => receivedNotDeliveredFilters({ companyId, branchId, status, range }),
    [branchId, companyId, range, status],
  );
  const table = useServerTable({ filters, searchMode: 'submit' });

  const query = useMemo<ServerListQuery<ParcelSearchFilters>>(
    () => ({
      page: table.page,
      pageSize: table.pageSize,
      search: table.request.search,
      sort: RECEIVED_NOT_DELIVERED_SORT,
      filters,
    }),
    [filters, table.page, table.pageSize, table.request.search],
  );
  const listQuery = useSearchParcelsQuery(query, { skip: !companyId || !branchId });

  return { table, listQuery, filters, status, setStatus, range, setRange };
}
