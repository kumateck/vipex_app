import { useState } from 'react';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { useListLocationOptionsQuery } from '@/features/locations/api/locations.api';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import { ANALYTICS_PERMISSION_KEYS, hasAnalyticsPermission } from '../permissions';
import { ANALYTICS_ALL, type AnalyticsPermissionKey, type AnalyticsResolvedScope } from '../types';
import { analyticsRangeLabel } from '../utils/analytics-dates';
import { resolveAnalyticsScope } from '../utils/scope';
import { useAnalyticsData, type AnalyticsModules } from './use-analytics-data';

/** Analytics page state: scope, the modules the user may see, scope labels and live figures. */
export function useAnalyticsPage() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const [scope, setScope] = useState<AnalyticsResolvedScope>(() =>
    resolveAnalyticsScope({
      user,
      selectedBranchId: ANALYTICS_ALL,
      selectedLocationId: ANALYTICS_ALL,
      dateRange: 'today',
    }),
  );

  const permissions = user?.permissions ?? [];
  const can = (key: AnalyticsPermissionKey) => hasAnalyticsPermission(permissions, key);
  const modules: AnalyticsModules = {
    basic:
      can(ANALYTICS_PERMISSION_KEYS.basic) || permissions.includes(PermissionKeys.CanReadDashboard),
    operational: can(ANALYTICS_PERMISSION_KEYS.operational),
    financial: can(ANALYTICS_PERMISSION_KEYS.financial),
    branch: can(ANALYTICS_PERMISSION_KEYS.branch),
    global: can(ANALYTICS_PERMISSION_KEYS.global),
    personal: can(ANALYTICS_PERMISSION_KEYS.personal),
  };
  const hasAnyModule = Object.values(modules).some(Boolean);

  const { data: branchOptions = [] } = useListBranchOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const locationBranchId =
    scope.branchId && scope.branchId !== ANALYTICS_ALL ? scope.branchId : undefined;
  const { data: locationOptions = [] } = useListLocationOptionsQuery(
    { companyId, branchId: locationBranchId },
    { skip: !companyId || scope.meta.mode === 'LOCATION' },
  );

  const branchLabel =
    scope.branchId && scope.branchId !== ANALYTICS_ALL
      ? branchOptions.find((b) => b.id === scope.branchId)?.name ||
        (user?.branch?.id === scope.branchId ? user.branch.name : null) ||
        '-'
      : 'All branches';
  const locationLabel =
    scope.locationId && scope.locationId !== ANALYTICS_ALL
      ? locationOptions.find((l) => l.id === scope.locationId)?.name ||
        (user?.location?.id === scope.locationId ? user.location.name : null) ||
        '-'
      : 'All locations';

  const data = useAnalyticsData(scope, modules, user);

  return {
    scope,
    applyScope: setScope,
    modules,
    hasAnyModule,
    branchLabel,
    locationLabel,
    rangeLabel: analyticsRangeLabel(scope.dateRange),
    data,
  };
}
