import { describe, expect, test } from 'bun:test';
import { ROUTES } from '../routes';
import type { Route } from '../types';
import { buildBreadcrumbs, indexNavigation, isNestedPath } from './build-breadcrumbs';

const routes = [
  {
    title: 'Operations',
    menu: [
      {
        title: 'Booking & Shipping',
        icon: () => null,
        items: [
          { title: 'Self-Service Bookings', url: '/parcels/self-service' },
          { title: 'Consignments', url: '/parcels/processed' },
        ],
      },
    ],
  },
  {
    title: 'Supply Chain',
    menu: [
      {
        title: 'Inventory',
        icon: () => null,
        url: '/inventory',
        items: [
          {
            title: 'Operate Daily Inventory',
            children: [{ title: 'Stock Requests', url: '/inventory/stock-requests' }],
          },
        ],
      },
    ],
  },
] as unknown as Route[];
const entries = indexNavigation(routes);

describe('buildBreadcrumbs', () => {
  test('a menu page ends with itself, unlinked', () => {
    expect(buildBreadcrumbs('/parcels/self-service', entries)).toEqual([
      { label: 'Operations' },
      { label: 'Booking & Shipping', to: undefined },
      { label: 'Self-Service Bookings' },
    ]);
  });

  test('a detail page links back to its list and hides the id', () => {
    const crumbs = buildBreadcrumbs('/parcels/self-service/g1q8sk4vtv90yo41slsobq04', entries);
    expect(crumbs.at(-2)).toEqual({ label: 'Self-Service Bookings', to: '/parcels/self-service' });
    expect(crumbs.at(-1)).toEqual({ label: 'Details' });
    expect(JSON.stringify(crumbs)).not.toContain('g1q8sk4');
  });

  test('action segments name the page; the closest menu page wins', () => {
    const view = buildBreadcrumbs('/inventory/stock-requests/view/abc123def456ghi789jkl0', entries);
    expect(view.map((c) => c.label)).toEqual([
      'Supply Chain',
      'Inventory',
      'Operate Daily Inventory',
      'Stock Requests',
      'Details',
    ]);
    expect(buildBreadcrumbs('/inventory/stock-requests/create', entries).at(-1)?.label).toBe('New');
    expect(buildBreadcrumbs('/parcels/processed/42/receive', entries).at(-1)?.label).toBe(
      'Receive',
    );
  });

  test('short codes with digits are treated as ids', () => {
    expect(buildBreadcrumbs('/parcels/self-service/ssd4w', entries).at(-1)).toEqual({
      label: 'Details',
    });
  });

  test('paths outside the navigation have no breadcrumbs', () => {
    expect(buildBreadcrumbs('/parcels-other', entries)).toEqual([]);
    expect(buildBreadcrumbs('/', entries)).toEqual([]);
  });

  test('nested means below a menu page', () => {
    expect(isNestedPath('/parcels/self-service', entries)).toBe(false);
    expect(isNestedPath('/parcels/self-service/abc', entries)).toBe(true);
  });

  test('the self-service completion page has a way back in the real navigation', () => {
    const crumbs = buildBreadcrumbs(
      '/parcels/self-service/abc123def456ghi789jkl0',
      indexNavigation(ROUTES),
    );
    expect(crumbs.at(-2)?.to).toBe('/parcels/self-service');
  });
});
