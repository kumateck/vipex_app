import { describe, expect, test } from 'bun:test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { PermissionKeys, RoutePermissionOverrides } from '@/shared/permissions/constants';
import { CATALOG_REPORT_DEFS } from '@/features/reporting/reports-center/catalog';
import { CATALOG_REPORTS } from './registry';

const PAGES = join(import.meta.dir, '../../../../pages/(private)/reports');

/** `/reports/...` route of every page that opens a catalog report, by report key. */
function catalogRoutes() {
  const routes = new Map<string, string>();
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name === 'page.tsx') {
        const key = /initialReport="([^"]+)"/.exec(readFileSync(path, 'utf8'))?.[1];
        const route = `/reports/${relative(PAGES, dir)}`;
        if (key && key in CATALOG_REPORT_DEFS) routes.set(key, route);
      }
    }
  };
  walk(PAGES);
  return routes;
}

describe('report catalog registry', () => {
  test('keys are unique and every report has a known permission', () => {
    const keys = CATALOG_REPORTS.map((report) => report.key);
    expect(new Set(keys).size).toBe(keys.length);
    const known = new Set<string>(Object.values(PermissionKeys));
    for (const report of CATALOG_REPORTS) {
      expect(known.has(report.permission)).toBe(true);
      expect(report.permission.startsWith('CanViewReport')).toBe(true);
    }
  });

  test('server endpoints and client reports match one to one, with the same permission', () => {
    const server = new Map(CATALOG_REPORTS.map((report) => [report.key, report.permission]));
    const client = new Map(
      Object.values(CATALOG_REPORT_DEFS).map((def) => [def.key as string, def.permission]),
    );
    expect([...client.keys()].sort()).toEqual([...server.keys()].sort());
    for (const [key, permission] of client) expect(server.get(key)).toBe(permission);
  });

  test("each report's page route is gated by the same permission as its endpoint", () => {
    const routes = catalogRoutes();
    expect(routes.size).toBe(CATALOG_REPORTS.length);
    for (const report of CATALOG_REPORTS) {
      const route = routes.get(report.key);
      expect(route).toBeDefined();
      expect(RoutePermissionOverrides[route!]).toBe(report.permission as never);
    }
  });

  test('every report query builds for a full scope', () => {
    const scope = {
      companyId: 'c1',
      branchId: 'b1',
      departmentId: 'd1',
      employeeId: 'e1',
      customerId: 'cu1',
      payrollCycleId: 'p1',
      from: new Date('2026-12-01T00:00:00Z'),
      until: new Date('2026-12-08T00:00:00Z'),
      now: new Date('2026-12-10T00:00:00Z'),
    };
    for (const report of CATALOG_REPORTS) expect(() => report.query(scope)).not.toThrow();
  });
});
