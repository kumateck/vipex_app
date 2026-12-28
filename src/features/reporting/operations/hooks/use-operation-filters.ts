import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { BranchType } from '@/db/schemas/enums';
import { useAuthStore } from '@/stores/auth-store';
import { canSelectDailyCashierSalesCashier, type Operation } from '@/shared/reporting';
import { operationsApi } from '../services';
import { filterLabels, initialFilters, invalidPeriod, periodQuery } from '../utils/filters';
import type { Draft } from '../types';

export function useOperationFilters(kind: Operation) {
  const stock = kind === 'branch-stock';
  const user = useAuthStore((s) => s.user);
  const headOffice = user?.branch?.type === BranchType.HEADOFFICE;
  const self = !stock && !canSelectDailyCashierSalesCashier(user);
  const viewer = [
    user?.company?.id,
    user?.branch?.id,
    user?.id,
    headOffice,
    self,
    user?.permissions?.includes('CanReadAccounting'),
  ].join('/');
  const { state } = useLocation();
  const linked = state?.kind === kind && state?.viewer === viewer ? state : undefined;
  const [draft, setDraft] = useState<Draft>(() => linked?.draft ?? initialFilters(stock));
  const [page, setPage] = useState(linked?.loaded ? 1 : 0);
  const update = (change: Partial<Draft>) => {
    setPage(0);
    setDraft((prev) => ({
      ...prev,
      ...change,
      ...('branchId' in change ? { locationId: undefined } : {}),
      ...('branchId' in change || 'locationId' in change
        ? { officeId: undefined, cashierId: undefined }
        : {}),
      ...('departmentId' in change ? { cashierId: undefined } : {}),
    }));
  };
  const options = operationsApi.useOperationOptionsQuery({ kind, viewer });
  const data = options.currentData;
  const filters = useMemo(() => {
    if (!data) return null;
    const branchId = headOffice ? draft.branchId : user?.branch?.id;
    const locations = data.locations.filter((r) => !branchId || r.branchId === branchId);
    const locationIds = new Set(locations.map((r) => r.id));
    const offices = data.offices.filter((r) =>
      draft.locationId ? r.locationId === draft.locationId : locationIds.has(r.locationId),
    );
    const cashiers = new Map(
      data.cashiers
        .filter(
          (r) =>
            (!branchId || branchId === r.branchId) &&
            (!draft.departmentId || draft.departmentId === r.departmentId) &&
            (!draft.locationId || draft.locationId === r.locationId),
        )
        .map((r) => [r.id, r]),
    );
    const query = periodQuery(draft, stock);
    const labels = filterLabels(
      query,
      data,
      stock,
      headOffice ? 'All branches' : (user?.branch?.name ?? 'My branch'),
      self ? (user?.fullname ?? 'My sales') : 'All cashiers',
    );
    return {
      locations,
      offices,
      cashiers: Array.from(cashiers.values()),
      query,
      labels,
      error: invalidPeriod(query),
    };
  }, [data, draft, stock, user, headOffice, self]);
  return { draft, update, stock, headOffice, self, user, viewer, filters, options, page, setPage };
}

export type OperationFilters = ReturnType<typeof useOperationFilters>;
