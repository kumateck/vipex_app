import { Elysia, t } from 'elysia';
import { authPlugin, requireAuth, requirePermissions } from '@/server/plugins/auth';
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

export const operationRoutes = new Elysia({ name: 'reporting-operations' })
  .use(authPlugin)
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
      waitingOnly: t.Optional(t.BooleanString()),
    }),
    beforeHandle: stock,
    detail: { tags: ['Reporting'], summary: 'Branch receipts and current uncollected stock' },
  });
