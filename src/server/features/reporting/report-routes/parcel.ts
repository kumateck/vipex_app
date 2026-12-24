import { Elysia, t } from 'elysia';
import { resolveCatalogScope } from '../report-catalog/scope';
import { listDeliveryOptionsRepo } from '../repository';
import { UUID } from '@/server/schemas/common';
import { authPlugin, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  getDeliveryPerformanceReportSvc,
  getParcelStatusSummaryReportSvc,
  getStickerPrintUsageReportSvc,
} from '../service';

export const parcelReportRoutes = new Elysia({ name: 'reporting-parcel' })
  .use(authPlugin)
  .get(
    '/delivery-performance/options',
    ({ user }) => listDeliveryOptionsRepo(resolveCatalogScope(user!, {}, { dated: false })),
    {
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanViewReportParcelsDeliveryPerformance),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'List destination branches, riders and delivery cashiers for Delivery Performance',
        operationId: 'listDeliveryPerformanceOptions',
      },
    },
  )
  .get(
    '/delivery-performance',
    async ({ user, query }) => {
      const { companyId, branchId } = resolveCatalogScope(user!, query, { dated: false });
      return getDeliveryPerformanceReportSvc({
        companyId,
        branchId,
        deliveryCashierUserId: query.deliveryCashierUserId ?? null,
        riderUserId: query.riderUserId ?? null,
        from: query.from,
        to: query.to,
      });
    },
    {
      query: t.Object({
        branchId: t.Optional(UUID),
        riderUserId: t.Optional(UUID),
        deliveryCashierUserId: t.Optional(UUID),
        from: t.String({ format: 'date' }),
        to: t.String({ format: 'date' }),
      }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanViewReportParcelsDeliveryPerformance),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Delivery performance report',
        operationId: 'getDeliveryPerformanceReport',
      },
    },
  )

  .get(
    '/parcel-status-summary',
    async ({ user, query }) =>
      getParcelStatusSummaryReportSvc({
        companyId: user!.companyId!,
        branchId: query.branchId ?? null,
        from: query.from ?? null,
        to: query.to ?? null,
      }),
    {
      query: t.Object({
        branchId: t.Optional(UUID),
        from: t.Optional(t.String({ format: 'date' })),
        to: t.Optional(t.String({ format: 'date' })),
      }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanViewReportParcelsStatusSummary),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Parcel status summary report',
        operationId: 'getParcelStatusSummaryReport',
      },
    },
  )
  .get(
    '/sticker-print-usage',
    async ({ user, query }) =>
      getStickerPrintUsageReportSvc({
        companyId: user!.companyId!,
        branchId: query.branchId ?? null,
        from: query.from ?? null,
        to: query.to ?? null,
      }),
    {
      query: t.Object({
        branchId: t.Optional(UUID),
        from: t.Optional(t.String({ format: 'date' })),
        to: t.Optional(t.String({ format: 'date' })),
      }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanViewReportStickerPrintUsage),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Sticker print usage report',
        operationId: 'getStickerPrintUsageReport',
      },
    },
  );
