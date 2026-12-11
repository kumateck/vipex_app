import type { Route, SubItem } from '../types';

/** One step of the trail. The last crumb (the current page) has no link. */
export interface Crumb {
  label: string;
  to?: string;
}

interface Entry {
  url: string;
  trail: Crumb[];
}

// Database ids (cuid2, uuid, numbers, codes) are never shown; they become "Details". Route words
// such as `edit` or `qr-print` contain no digits.
const ID_SEGMENT = /^(?:[a-z0-9]{20,32}|[0-9a-f]{8}-[0-9a-f-]{27}|[a-z-]*\d[a-z0-9-]*)$/i;
const ACTION_LABELS: Record<string, string> = {
  create: 'New',
  new: 'New',
  edit: 'Edit',
  view: 'Details',
};

function collect(items: SubItem[] | undefined, trail: Crumb[], out: Entry[]) {
  for (const item of items ?? []) {
    const crumb = { label: item.title, to: item.url };
    if (item.url) out.push({ url: item.url, trail: [...trail, crumb] });
    collect(item.children, [...trail, crumb], out);
  }
}

/** Every navigation url with the titles leading to it, longest url first. */
export function indexNavigation(routes: Route[]): Entry[] {
  const out: Entry[] = [];
  for (const route of routes) {
    const group: Crumb = { label: route.title };
    for (const menu of route.menu) {
      const crumb = { label: menu.title, to: menu.url };
      if (menu.url) out.push({ url: menu.url, trail: [group, crumb] });
      collect(menu.items, [group, crumb], out);
    }
  }
  return out.toSorted((a, b) => b.url.length - a.url.length);
}

function humanize(segment: string) {
  const words = segment.replace(/[-_]+/g, ' ').trim();
  return words ? words[0]!.toUpperCase() + words.slice(1) : '';
}

/** Label for the part of the path below the closest menu page, for example `edit/abc…` → "Edit". */
function nestedLabel(rest: string[]) {
  const named = rest.filter((segment) => !ID_SEGMENT.test(segment));
  const last = named.at(-1);
  if (!last) return 'Details';
  return ACTION_LABELS[last.toLowerCase()] ?? humanize(last);
}

/**
 * Breadcrumbs for a path, from the navigation tree. A page below a menu page (a detail,
 * edit or create page) gets the menu trail plus one crumb for itself. Returns an empty list
 * for paths outside the navigation.
 */
export function buildBreadcrumbs(pathname: string, entries: Entry[]): Crumb[] {
  const path = pathname.replace(/\/+$/, '') || '/';
  const match = entries.find((entry) => path === entry.url || path.startsWith(`${entry.url}/`));
  if (!match) return [];
  const trail = match.trail.map((crumb) => ({ ...crumb }));
  const rest = path.slice(match.url.length).split('/').filter(Boolean);
  if (!rest.length) {
    // The current page is the last crumb: no link to itself.
    delete trail[trail.length - 1]!.to;
    return dropDuplicateLinks(trail);
  }
  return dropDuplicateLinks([...trail, { label: nestedLabel(rest) }]);
}

/** A parent group without its own page shares nothing to link; keep its label only. */
function dropDuplicateLinks(trail: Crumb[]) {
  return trail.filter((crumb, index) => index === 0 || crumb.label !== trail[index - 1]!.label);
}

/** True when the path is below a menu page, where a way back matters most. */
export function isNestedPath(pathname: string, entries: Entry[]) {
  const path = pathname.replace(/\/+$/, '');
  const match = entries.find((entry) => path === entry.url || path.startsWith(`${entry.url}/`));
  return Boolean(match && path !== match.url);
}
