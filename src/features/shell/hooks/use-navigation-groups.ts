import { useMemo } from 'react';
import {
  filterRoutesByPermissions,
  normalizeModuleRows,
  withDynamicDashboardRoute,
} from '@/components/sidebar/sidebar-permissions';
import { useListCompanyModulesQuery } from '@/features/company-modules/api';
import {
  dashboardPathForDomain,
  resolvePrimaryDomain,
} from '@/features/dashboard/domain-dashboard';
import { ROUTES } from '@/shared/navigation';
import { canViewMyDailySales } from '@/shared/reporting';
import { useAuthStore } from '@/stores/auth-store';
import { buildNavGroups, getNavGroupFlags } from '../utils/build-nav-groups';

const NO_PERMISSIONS: string[] = [];

/**
 * Navigation groups the signed-in user may see: filtered by permissions, enabled
 * company modules and role (maintenance), with the role's dashboard URL.
 * Shared by the classic sidebar and the workspace shell, so both show the same entries.
 */
export function useNavigationGroups() {
  const user = useAuthStore((state) => state.user);
  const permissions = user?.permissions ?? NO_PERMISSIONS;
  const roleName = user?.role?.name;
  const showDailySales = canViewMyDailySales(user);
  const companyAccountingEnabled = user?.company?.useAccounting ?? false;
  const { data: companyModules } = useListCompanyModulesQuery();

  const enabledModules = useMemo(() => {
    const modules = new Set<string>();
    for (const module of normalizeModuleRows(companyModules)) {
      if (module.isEnabled) modules.add(module.code);
    }
    if (companyAccountingEnabled) modules.add('accounting');
    return modules;
  }, [companyAccountingEnabled, companyModules]);

  const dashboardUrl = dashboardPathForDomain(resolvePrimaryDomain(user));

  return useMemo(() => {
    const routes = filterRoutesByPermissions(
      withDynamicDashboardRoute(ROUTES, dashboardUrl),
      new Set(permissions),
      enabledModules,
      roleName,
      showDailySales,
    );
    const flags = getNavGroupFlags(routes);
    return { groups: buildNavGroups(routes, flags), flags };
  }, [dashboardUrl, enabledModules, permissions, roleName, showDailySales]);
}
