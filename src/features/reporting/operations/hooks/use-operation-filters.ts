import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { BranchType } from '@/db/schemas/enums';
import { useAuthStore } from '@/stores/auth-store';
import { canSelectDailyCashierSalesCashier, type Operation } from '@/shared/reporting';
import { operationsApi } from '../services';
import { filterLabels, initialFilters, invalidPeriod, periodQuery } from '../utils/filters';
import { stockStatusChange, stockStatusOptions, stockStatusQuery } from '../utils/stock-status';
import type { Draft } from '../types';

export function useOperationFilters(kind: Operation, byStatus = false) {
  const parcels = kind !== 'shift-sales';
  const transit = kind === 'in-transit-in' || kind === 'in-transit-out' ? kind : undefined;
  const outgoing = kind === 'in-transit-out';
  const user = useAuthStore((s) => s.user);
  const headOffice = user?.branch?.type === BranchType.HEADOFFICE;
  const self = !parcels && !canSelectDailyCashierSalesCashier(user);
  const viewer = [
    user?.company?.id,
    user?.branch?.id,
    user?.id,
    headOffice,
    self,
    user?.permissions?.includes('CanReadAccounting'),
  ].join('/');
  const { state } = useLocation();
  const linked = !byStatus && state?.kind === kind && state?.viewer === viewer ? state : undefined;
  const [draft, setDraft] = useState<Draft>(
    () => linked?.draft ?? { ...initialFilters(parcels, !!transit), waitingOnly: !byStatus },
  );
  const [page, setPage] = useState(linked?.loaded ? 1 : 0);
  const update = (change: Partial<Draft>) => {
    setPage(0);
    setDraft((prev) => ({
      ...prev,
      ...(byStatus ? stockStatusChange(prev, change) : change),
      ...((outgoing ? 'otherBranchId' : 'branchId') in change ? { locationId: undefined } : {}),
      ...('branchId' in change || 'locationId' in change ? { cashierId: undefined } : {}),
    }));
  };
  const options = operationsApi.useOperationOptionsQuery({ kind, viewer });
  const data = options.currentData;
  const filters = useMemo(() => {
    if (!data) return null;
    const branchId = headOffice ? draft.branchId : user?.branch?.id;
    const destination = outgoing ? draft.otherBranchId : branchId;
    const locations = data.locations.filter((r) => !destination || r.branchId === destination);
    const cashiers = new Map(
      data.cashiers
        .filter(
          (r) =>
            (!branchId || branchId === r.branchId) &&
            (!draft.locationId || draft.locationId === r.locationId),
        )
        .map((r) => [r.id, r]),
    );
    const query = {
      ...periodQuery(draft, parcels, !!transit),
      ...(byStatus ? stockStatusQuery(draft) : {}),
    };
    const labels = filterLabels(
      query,
      data,
      parcels,
      headOffice ? 'All branches' : (user?.branch?.name ?? 'My branch'),
      self ? (user?.fullname ?? 'My sales') : 'All cashiers',
      transit,
    );
    return {
      locations,
      cashiers: Array.from(cashiers.values()),
      query,
      labels,
      error: invalidPeriod(query),
    };
  }, [data, draft, byStatus, parcels, transit, outgoing, user, headOffice, self]);
  return {
    draft,
    byStatus,
    statusOptions: stockStatusOptions(draft.waitingOnly),
    update,
    parcels,
    transit,
    outgoing,
    headOffice,
    self,
    user,
    viewer,
    filters,
    options,
    page,
    setPage,
  };
}

export type OperationFilters = ReturnType<typeof useOperationFilters>;
