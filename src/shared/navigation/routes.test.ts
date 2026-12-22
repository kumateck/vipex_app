import { createHash } from 'node:crypto';
import { describe, expect, it } from 'bun:test';
import { filterRoutesByPermissions } from '@/components/sidebar/sidebar-permissions';
import { CashierType, UserType } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { canViewMyDailySales } from '@/shared/reporting';
import { isImplementedReportUrl } from './report-availability';
import { ROUTES } from './routes';
import type { SubItem } from './types';

function collectUrls(): string[] {
  const urls: string[] = [];
  const walk = (node: { url?: string; items?: SubItem[]; children?: SubItem[] }) => {
    if (node.url) urls.push(node.url);
    for (const child of [...(node.items ?? []), ...(node.children ?? [])]) walk(child);
  };
  for (const group of ROUTES) for (const item of group.menu) walk(item);
  return urls;
}

// Guards the split of the former 1,998-line navigation.tsx into per-domain files.
// If you change navigation on purpose, update the expected values in the same change.
describe('navigation routes', () => {
  it('keeps the group order', () => {
    expect(ROUTES.map((group) => group.title)).toEqual([
      'Workspace',
      'Operations',
      'Fleet Transport',
      'Commercial',
      'Finance',
      'Human Capital',
      'Supply Chain',
      'Governance',
      'Insights',
      'Technology',
    ]);
  });

  it('keeps every page URL, once, in the same order', () => {
    const urls = collectUrls();
    expect(urls).toHaveLength(311);
    expect(new Set(urls).size).toBe(urls.length);
    expect(createHash('sha256').update(urls.join('\n')).digest('hex').slice(0, 16)).toBe(
      '64e3a3a820cfc289',
    );
  });

  it('hides report pages that do not exist yet', () => {
    const reportUrls = collectUrls().filter((url) => url.startsWith('/reports/'));
    expect(reportUrls.length).toBeGreaterThan(0);
    expect(reportUrls.every((url) => isImplementedReportUrl(url))).toBe(true);
  });
});

describe('cashier sidebar', () => {
  function cashierItems(permissions: string[], user: { cashierType?: number; userType?: number }) {
    const routes = filterRoutesByPermissions(
      ROUTES,
      new Set(permissions),
      new Set(),
      null,
      canViewMyDailySales({ ...user, permissions }),
    );
    return (
      routes
        .find((group) => group.title === 'Finance')
        ?.menu.find((item) => item.title === 'Cashier Session Mgt')?.items ?? []
    );
  }

  const dailySales = { title: 'My Daily Sales', url: '/cashier/my-daily-sales' };

  it('shows personal sales without accounting or other session menu permissions', () => {
    expect(
      cashierItems([PermissionKeys.CanReadCashierSessions], { cashierType: CashierType.SENDING }),
    ).toEqual([dailySales]);
    expect(
      cashierItems([PermissionKeys.CanViewReportCashierShifts], { userType: UserType.CASHIER }),
    ).toEqual([dailySales]);
  });

  it('keeps the existing session links and does not leak the entry between users', () => {
    const permissions = [
      PermissionKeys.CanReadCashierSessions,
      PermissionKeys.CanReadActiveCashierSessions,
    ];
    const links = cashierItems(permissions, { cashierType: CashierType.FULL });
    expect(links.map((item) => item.title)).toEqual(['My Daily Sales', 'Active Sessions']);
    expect(cashierItems(permissions, {}).map((item) => item.title)).toEqual(['Active Sessions']);
    expect(cashierItems([], { userType: UserType.CASHIER })).toEqual([]);
  });
});
