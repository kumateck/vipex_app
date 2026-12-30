import { Elysia, t } from 'elysia';
import { authPlugin, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { ParcelStatus } from '@/db/schemas/enums';
import { UUID } from '@/server/schemas/common';
import { PermissionKeys } from '@/shared/permissions/constants';
import { operationOptions } from './options';
import { loadOperations } from './service';

const date = t.String({ format: 'date' });
const filters = {
  to: date,
  branchId: t.Optional(UUID),
  locationId: t.Optional(UUID),
  departmentId: t.Optional(UUID),
  monthly: t.Optional(t.BooleanString()),
  page: t.Optional(t.Numeric({ minimum: 1, maximum: 100000, multipleOf: 1 })),
};
const sales = [requireAuth(), requirePermissions(PermissionKeys.CanViewReportCashierShifts)];
const stock = [requireAuth(), requirePermissions(PermissionKeys.CanViewReportParcelsRegister)];

const incoming = [
  requireAuth(),
  requirePermissions(PermissionKeys.CanViewReportParcelsInTransitIncoming),
];
const outgoing = [
  requireAuth(),
  requirePermissions(PermissionKeys.CanViewReportParcelsInTransitOutgoing),
];
const transitQuery = t.Object({
  to: date,
  from: t.Optional(date),
  branchId: filters.branchId,
  otherBranchId: t.Optional(UUID),
  locationId: filters.locationId,
  monthly: filters.monthly,
  page: filters.page,
  waitingOnly: t.Optional(t.BooleanString()),
});

export const operationRoutes = new Elysia({ name: 'reporting-operations' })
  .use(authPlugin)
  .get('/in-transit-in/options', ({ user }) => operationOptions(user!, 'in-transit-in'), {
    beforeHandle: incoming,
  })
  .get('/in-transit-out/options', ({ user }) => operationOptions(user!, 'in-transit-out'), {
    beforeHandle: outgoing,
  })
  .get('/in-transit-in', ({ user, query }) => loadOperations(user!, 'in-transit-in', query), {
    query: transitQuery,
    beforeHandle: incoming,
  })
  .get('/in-transit-out', ({ user, query }) => loadOperations(user!, 'in-transit-out', query), {
    query: transitQuery,
    beforeHandle: outgoing,
  })
  .get('/shift-sales/options', ({ user }) => operationOptions(user!, 'shift-sales'), {
    beforeHandle: sales,
  })
  .get('/branch-stock/options', ({ user }) => operationOptions(user!, 'branch-stock'), {
    beforeHandle: stock,
  })
  .get('/shift-sales', ({ user, query }) => loadOperations(user!, 'shift-sales', query), {
    query: t.Object({ ...filters, from: date, cashierId: t.Optional(UUID) }),
    beforeHandle: sales,
    detail: { tags: ['Reporting'], summary: 'Shift sales and daily Accounts confirmations' },
  })
  .get('/branch-stock', ({ user, query }) => loadOperations(user!, 'branch-stock', query), {
    query: t.Object({
      ...filters,
      from: t.Optional(date),
      officeId: t.Optional(UUID),
      byStatus: t.Optional(t.BooleanString()),
      status: t.Optional(
        t.Numeric({
          minimum: ParcelStatus.CREATED,
          maximum: ParcelStatus.RETURN_TO_SOURCE,
          multipleOf: 1,
        }),
      ),
      waitingOnly: t.Optional(t.BooleanString()),
    }),
    beforeHandle: stock,
    detail: { tags: ['Reporting'], summary: 'Branch receipts and current uncollected stock' },
  });
