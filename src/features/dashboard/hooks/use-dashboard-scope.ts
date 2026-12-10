import { useMemo, useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import type { DashboardScope } from '../components/dashboard-scope-filter-bar';
import { isoDate } from '../utils/formatters';

/** Scope chosen in the dashboard filter bar, the signed-in user and their permission set. */
export function useDashboardScope() {
  const user = useAuthStore((state) => state.user);
  const [scope, setScope] = useState<DashboardScope | null>(null);
  const permissionList = user?.permissions;
  const permissions = useMemo(() => new Set(permissionList ?? []), [permissionList]);

  return {
    user,
    permissions,
    scope,
    setScope,
    /** Queries wait until a scope has been applied. */
    skip: !scope,
    from: isoDate(scope?.dateRange?.from),
    to: isoDate(scope?.dateRange?.to ?? scope?.dateRange?.from),
    branchId: scope?.branchId ?? null,
    locationId: scope?.locationId ?? null,
  };
}

export type DashboardScopeState = ReturnType<typeof useDashboardScope>;
