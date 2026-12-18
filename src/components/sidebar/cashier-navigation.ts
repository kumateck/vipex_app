import type { Route } from './navigation';

const dailySales = { title: 'My Daily Sales', url: '/cashier/my-daily-sales' };

/** Personal links belong only in the signed-in cashier's menu. */
export function withCashierNavigation(routes: Route[], showDailySales: boolean): Route[] {
  if (!showDailySales) return routes;
  return routes.map((group) => {
    if (group.title !== 'Finance') return group;
    const menu = group.menu.map((item) => {
      if (item.title !== 'Cashier Session Mgt') return item;
      const items = item.items ?? [];
      if (items.some((entry) => entry.url === dailySales.url)) return item;
      return { ...item, items: [dailySales, ...items] };
    });
    return { ...group, menu };
  });
}
