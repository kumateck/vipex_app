import { Elysia, t } from 'elysia';
import {
  authPlugin,
  requireAuth,
  requireModuleEnabled,
  requirePermissions,
} from '@/server/plugins/auth';
import { UUID } from '@/server/schemas/common';
import { CATALOG_REPORTS } from './registry';
import { runCatalogReport } from './run';
import { resolveCatalogScope } from './scope';
import type { CatalogReportDefinition } from './types';

const query = t.Object({
  from: t.Optional(t.String({ format: 'date' })),
  to: t.Optional(t.String({ format: 'date' })),
  branchId: t.Optional(UUID),
  departmentId: t.Optional(UUID),
  employeeId: t.Optional(UUID),
  customerId: t.Optional(UUID),
  payrollCycleId: t.Optional(UUID),
  deliveryStatus: t.Optional(t.Union([t.Literal('completed'), t.Literal('awaiting-cashier')])),
  feeCharge: t.Optional(t.Union([t.Literal('with-fee'), t.Literal('no-fee')])),
});

function beforeHandle(report: CatalogReportDefinition) {
  return [
    requireAuth(),
    ...(report.module ? [requireModuleEnabled(report.module)] : []),
    requirePermissions(report.permission),
  ];
}

/** `GET /reports/catalog/<key>`: one route per catalog report, gated by its own permission. */
export const reportCatalogRoutes = new Elysia({ name: 'report-catalog' }).use(authPlugin);

for (const report of CATALOG_REPORTS) {
  reportCatalogRoutes.get(
    `/catalog/${report.key}`,
    ({ user, query: params }) =>
      runCatalogReport(report, resolveCatalogScope(user!, params, report)),
    {
      query,
      beforeHandle: beforeHandle(report),
      detail: { tags: ['Reporting'], summary: report.summary },
    },
  );
}
