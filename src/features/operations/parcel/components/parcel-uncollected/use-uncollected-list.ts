import { useMemo, useState } from 'react';
import { ParcelStatus } from '@/db/schemas/enums';
import type { ServerListQuery } from '@/services/rtk-query';
import { useServerTable } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import { useSearchParcelsQuery } from '../../api/parcel.api';

type UncollectedFilters = {
  companyId?: string | null;
  destinationId?: string | null;
  statuses?: number[] | null;
  agedOnly?: boolean | null;
  storageChargeAccruing?: boolean | null;
};

const DEFAULT_SORT = [{ field: 'createdAt', direction: 'desc' as const }];
const STATUSES = [ParcelStatus.AWAITING_PICKUP, ParcelStatus.HOME_DELIVERY_REQUESTED];

/** Aged / storage-accruing parcels at this branch. Parcel search: sent on Enter / Search only. */
export function useUncollectedList() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const branchId = user?.branch?.id ?? null;
  const [agedOnly, setAgedOnly] = useState(true);
  const [storageAccruingOnly, setStorageAccruingOnly] = useState(true);
  const table = useServerTable({
    resetKey: `${companyId}|${branchId}|${agedOnly}|${storageAccruingOnly}`,
    searchMode: 'submit',
  });

  const query = useMemo<ServerListQuery<UncollectedFilters>>(
    () => ({
      page: table.page,
      pageSize: table.pageSize,
      search: table.request.search,
      sort: table.request.sort?.length ? table.request.sort : DEFAULT_SORT,
      filters: {
        companyId,
        destinationId: branchId,
        statuses: STATUSES,
        agedOnly,
        storageChargeAccruing: storageAccruingOnly,
      },
    }),
    [
      agedOnly,
      branchId,
      companyId,
      storageAccruingOnly,
      table.page,
      table.pageSize,
      table.request.search,
      table.request.sort,
    ],
  );
  const listQuery = useSearchParcelsQuery(query, { skip: !companyId || !branchId });

  return {
    table,
    listQuery,
    agedOnly,
    setAgedOnly,
    storageAccruingOnly,
    setStorageAccruingOnly,
  };
}
