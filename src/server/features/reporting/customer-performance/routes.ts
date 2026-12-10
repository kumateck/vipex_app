import { Elysia, t } from 'elysia';
import { authPlugin, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { UUID } from '@/server/schemas/common';
import { PermissionKeys } from '@/shared/permissions/constants';
import { getCustomerPerformanceBranches, getCustomerPerformanceReport } from './service';
import { getInactiveCustomersReport } from './inactive-customers';
import { getCustomerOverdueReport } from './customer-overdue';

const beforeHandle = [requireAuth(), requirePermissions(PermissionKeys.CanViewReportCustomersTop)];
const inactiveAccess = [
  requireAuth(),
  requirePermissions(PermissionKeys.CanViewReportCustomersInactive),
];

export const customerPerformanceRoutes = new Elysia({ name: 'customer-performance' })
  .use(authPlugin)
  .get('/customer-performance/branches', ({ user }) => getCustomerPerformanceBranches(user!), {
    beforeHandle,
    detail: { tags: ['Reporting'], summary: 'List customer report payment branches' },
  })
  .get(
    '/customer-performance',
    ({ user, query }) =>
      getCustomerPerformanceReport(user!, { ...query, role: query.role ?? 'all' }),
    {
      query: t.Object({
        from: t.String({ format: 'date' }),
        to: t.String({ format: 'date' }),
        branchId: t.Optional(UUID),
        role: t.Optional(t.Union([t.Literal('all'), t.Literal('sender'), t.Literal('receiver')])),
      }),
      beforeHandle,
      detail: {
        tags: ['Reporting'],
        summary: 'Rank customers by collected parcel payments',
        operationId: 'getCustomerPerformance',
      },
    },
  )
  .get('/inactive-customers/branches', ({ user }) => getCustomerPerformanceBranches(user!), {
    beforeHandle: inactiveAccess,
    detail: {
      tags: ['Reporting'],
      summary: 'List payment branches for the inactive customers report',
    },
  })
  .get(
    '/inactive-customers',
    ({ user, query }) =>
      getInactiveCustomersReport(user!, { branchId: query.branchId, days: query.days ?? '90' }),
    {
      query: t.Object({
        branchId: t.Optional(UUID),
        days: t.Optional(
          t.Union([t.Literal('30'), t.Literal('60'), t.Literal('90'), t.Literal('180')]),
        ),
      }),
      beforeHandle: inactiveAccess,
      detail: {
        tags: ['Reporting'],
        summary: 'Previously paying customers outside the selected activity window',
      },
    },
  )
  .get(
    '/customer-overdue',
    ({ user, query }) =>
      getCustomerOverdueReport(user!.companyId, { ...query, band: query.band ?? 'all' }),
    {
      query: t.Object({
        band: t.Optional(
          t.Union([
            t.Literal('all'),
            t.Literal('1-30'),
            t.Literal('31-60'),
            t.Literal('61-90'),
            t.Literal('91+'),
          ]),
        ),
        customerSearch: t.Optional(t.String({ maxLength: 100 })),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanViewReportCustomersAging)],
      detail: { tags: ['Reporting'], summary: 'Outstanding customer credit past its due date' },
    },
  );
