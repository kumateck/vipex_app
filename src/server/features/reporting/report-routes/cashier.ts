import { Elysia, t } from 'elysia';
import { UUID } from '@/server/schemas/common';
import { BranchType } from '@/db/schemas/enums';
import { Forbidden } from '@/server/utils/http-error';
import { getDailyParcelAuditReportSvc } from '../daily-parcel-audit.service';
import {
  authPlugin,
  requireAuth,
  requireAnyPermissions,
  requirePermissions,
} from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import { canSelectDailyCashierSalesCashier } from '@/shared/reporting';
import { resolveCatalogScope } from '../report-catalog/scope';
import { listDailyCashierSalesOptionsRepo } from '../repository';
import {
  getCashierDaySessionsReportSvc,
  getDailyCashierSalesReportSvc,
  getShiftRevenueReportSvc,
  listDailyCashierSalesCashiersSvc,
} from '../service';

export const cashierReportRoutes = new Elysia({ name: 'reporting-cashier' })
  .use(authPlugin)
  .get(
    '/daily-parcel-audit',
    async ({ user, query }) => {
      const authUser = user!;
      if (!authUser.companyId) throw Forbidden('Authenticated user company context is missing');
      const isHeadOffice = authUser.branchType === BranchType.HEADOFFICE;
      const branchId = isHeadOffice ? (query.branchId ?? null) : (authUser.branchId ?? null);
      if (!isHeadOffice && !branchId)
        throw Forbidden('Authenticated user branch context is missing');
      return getDailyParcelAuditReportSvc({
        companyId: authUser.companyId,
        branchId,
        date: query.date,
      });
    },
    {
      query: t.Object({ date: t.String({ format: 'date' }), branchId: t.Optional(UUID) }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanViewReportParcelsDailyAudit),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Daily parcel payment and delivery audit',
        operationId: 'getDailyParcelAuditReport',
      },
    },
  )
  .get(
    '/daily-cashier-sales/options',
    ({ user }) => {
      const scope = resolveCatalogScope(user!, {}, { dated: false });
      if (!canSelectDailyCashierSalesCashier(user)) return { branches: [], locations: [] };
      return listDailyCashierSalesOptionsRepo(scope);
    },
    {
      beforeHandle: [
        requireAuth(),
        requireAnyPermissions(
          PermissionKeys.CanViewReportCashierShifts,
          PermissionKeys.CanReadAccounting,
        ),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'List branches and locations for Daily Cashier Sales',
        operationId: 'listDailyCashierSalesOptions',
      },
    },
  )
  .get(
    '/daily-cashier-sales/cashiers',
    async ({ user, query }) => {
      const authUser = user!;
      if (!authUser.companyId) {
        throw Forbidden('Authenticated user company context is missing');
      }

      const isHeadOffice = authUser.branchType === BranchType.HEADOFFICE;
      const effectiveBranchId = isHeadOffice ? (query.branchId ?? null) : authUser.branchId;
      if (!isHeadOffice && !effectiveBranchId) {
        throw Forbidden('Authenticated user branch/company context is missing');
      }

      const canSelectCashier = canSelectDailyCashierSalesCashier(authUser);

      return listDailyCashierSalesCashiersSvc({
        companyId: authUser.companyId,
        branchId: effectiveBranchId,
        canSelectCashier,
        date: query.date,
        locationId: query.locationId ?? null,
        cashierType: query.cashierType ?? null,
      });
    },
    {
      query: t.Object({
        date: t.String({ format: 'date' }),
        branchId: t.Optional(UUID),
        locationId: t.Optional(UUID),
        cashierType: t.Optional(t.Number()),
      }),
      response: t.Array(
        t.Object({
          id: UUID,
          name: t.String(),
        }),
      ),
      beforeHandle: [
        requireAuth(),
        requireAnyPermissions(
          PermissionKeys.CanViewReportCashierShifts,
          PermissionKeys.CanReadAccounting,
        ),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'List daily cashier sales cashier options',
        operationId: 'listDailyCashierSalesCashiers',
      },
    },
  )
  .get(
    '/daily-cashier-sales',
    async ({ user, query }) => {
      const authUser = user!;
      if (!authUser.companyId) {
        throw Forbidden('Authenticated user company context is missing');
      }

      const isHeadOffice = authUser.branchType === BranchType.HEADOFFICE;
      const effectiveBranchId = isHeadOffice ? (query.branchId ?? null) : authUser.branchId;
      if (!isHeadOffice && !effectiveBranchId) {
        throw Forbidden('Authenticated user branch/company context is missing');
      }

      const canSelectCashier = canSelectDailyCashierSalesCashier(authUser);

      return getDailyCashierSalesReportSvc({
        companyId: authUser.companyId,
        branchId: effectiveBranchId,
        viewerUserId: authUser.sub,
        canSelectCashier,
        date: query.date,
        requestedBranchId: query.branchId ?? null,
        locationId: query.locationId ?? null,
        cashierUserId: query.cashierUserId ?? null,
        cashierType: query.cashierType ?? null,
      });
    },
    {
      query: t.Object({
        date: t.String({ format: 'date' }),
        branchId: t.Optional(UUID),
        locationId: t.Optional(UUID),
        cashierUserId: t.Optional(UUID),
        cashierType: t.Optional(t.Number()),
      }),
      beforeHandle: [
        requireAuth(),
        requireAnyPermissions(
          PermissionKeys.CanViewReportCashierShifts,
          PermissionKeys.CanReadAccounting,
        ),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Daily cashier sales report by session and payment mode',
        operationId: 'getDailyCashierSalesReport',
      },
    },
  )

  .get(
    '/cashier-performance',
    async ({ user, query }) => {
      return getCashierDaySessionsReportSvc({
        companyId: user!.companyId!,
        cashierId: query.cashierId,
        branchId: query.branchId ?? null,
        date: query.date,
        includeTransactions: query.includeTransactions ?? true,
      });
    },
    {
      query: t.Object({
        cashierId: UUID,
        branchId: t.Optional(UUID),
        date: t.String({ format: 'date' }),
        includeTransactions: t.Optional(t.Boolean()),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanViewReportCashierShifts)],
      detail: {
        tags: ['Reporting'],
        summary: 'Cashier day sessions with transaction details',
        operationId: 'getCashierPerformanceReport',
      },
    },
  )
  .get(
    '/shift-revenue',
    async ({ user, query }) =>
      getShiftRevenueReportSvc({
        companyId: user!.companyId!,
        branchId: query.branchId ?? null,
        locationId: query.locationId ?? null,
        shiftSessionId: query.shiftSessionId ?? null,
        from: query.from,
        to: query.to,
      }),
    {
      query: t.Object({
        branchId: t.Optional(UUID),
        locationId: t.Optional(UUID),
        shiftSessionId: t.Optional(UUID),
        from: t.String({ format: 'date' }),
        to: t.String({ format: 'date' }),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanViewReportCashierRevenue)],
      detail: {
        tags: ['Reporting'],
        summary: 'Shift revenue report',
        operationId: 'getShiftRevenueReport',
      },
    },
  );
