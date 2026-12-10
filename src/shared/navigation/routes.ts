import { filterSubItems, isImplementedReportUrl } from './report-availability';
import { BASE_ROUTES } from './routes/index';
import type { MenuItem, Route } from './types';

const FILTERED_BASE_ROUTES: Route[] = BASE_ROUTES.map((route) => {
  const filteredMenu: MenuItem[] = [];
  for (const menuItem of route.menu) {
    const nextItems = filterSubItems(menuItem.items);
    const keepByUrl = isImplementedReportUrl(menuItem.url);
    const hasItems = Boolean(nextItems?.length);
    if (!keepByUrl && !hasItems) continue;
    filteredMenu.push({ ...menuItem, items: nextItems });
  }
  return { ...route, menu: filteredMenu };
}).filter((route) => route.menu.length > 0);

/** The full navigation tree, before permission and module filtering. */
export const ROUTES: Route[] = (() => {
  const order: string[] = [];
  const byDomain = new Map<string, MenuItem[]>();
  for (const route of FILTERED_BASE_ROUTES) {
    if (!byDomain.has(route.title)) order.push(route.title);
    const list = byDomain.get(route.title) ?? [];
    list.push(...route.menu);
    byDomain.set(route.title, list);
  }
  return order
    .map((title) => ({ title, menu: byDomain.get(title) ?? [] }))
    .filter((route) => route.menu.length > 0);
})();
