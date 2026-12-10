import { useCallback, useMemo } from 'react';
import { PermissionKeys } from '@/shared/permissions/constants';
import { ParcelStatus } from '@/db/schemas/enums';
import { useServerTable } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import { useSearchParcelsQuery } from '../../api/parcel.api';
import { useParcelSecondReceiver } from '../../hooks';

const statuses = [ParcelStatus.ADDRESS_COLLECTED, ParcelStatus.DISPATCHED];

/**
 * Upcoming handovers (address collected or dispatched) at this branch. Parcel search runs on the
 * heavy-read pool, so the search is sent on Enter / Search only.
 */
export function useCashierSecondReceivers() {
  const user = useAuthStore((state) => state.user);
  const canManage = (user?.permissions ?? []).includes(
    PermissionKeys.CanManageParcelSecondReceiver,
  );
  const companyId = user?.company?.id;
  const destinationId = user?.branch?.id;
  const table = useServerTable({ pageSize: 10, searchMode: 'submit' });
  const query = useMemo(
    () => ({ ...table.request, filters: { companyId, destinationId, statuses } }),
    [companyId, destinationId, table.request],
  );
  const list = useSearchParcelsQuery(query, {
    skip: !canManage || !companyId || !destinationId,
  });
  const refetch = list.refetch;
  const refresh = useCallback(() => {
    void refetch();
  }, [refetch]);
  const secondReceiver = useParcelSecondReceiver(refresh);
  return { list, secondReceiver, table };
}
