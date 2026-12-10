import { Elysia } from 'elysia';
import { sentryPlugin } from './plugins/sentry';
import { swaggerPlugin } from './plugins/swagger';
import { requestId } from './middlewares/requestId';
import { logger } from './middlewares/logger';
import { auditTrail } from './middlewares/audit-trail';
import { withRequestAdmission } from './middlewares/request-admission';
import { withDatabaseRequestScope } from './middlewares/database-request-scope';
import { errorHandler } from './middlewares/error-handler';
import { errorMonitorPlugin } from './services/observability/error-monitor/plugin';
import { rateLimit } from './middlewares/rate-limit';
import { health } from './routes/health';
import { api } from './routes';
import { HttpStatus } from './utils/http-status';
import { devMailRoutes } from './routes/dev-mail';
import { isDev } from './utils/env';
import { corsPlugin } from './plugins/cors';
import { usersInviteRoutes } from './features/auth/routes.invite-resend';
import { branchesRoutes } from './features/branches/routes';
import { locationsRoutes } from './features/locations/routes';
import { usersRoutes } from './features/users/routes';
import { customersRoutes } from './features/customers/routes';
import { bookingsRoutes } from './features/shipments/bookings.routes';
import { parcelsRoutes } from './features/shipments/parcels.routes';
import { parcelSecondReceiverRoutes } from './features/shipments/parcel-second-receiver.routes';
import { parcelInformationEditRoutes } from './features/shipments/parcel-information-edit.routes';
import { consignmentsRoutes } from './features/shipments/consignments.routes';
import { autoGroupingRoutes } from './features/consignments/auto-grouping.routes';
import { cashiersRoutes } from './features/cashiers/routes';
import { paymentsRoutes } from './features/payments/routes';
import { paymentCalculationRoutes } from './features/payments/calculation.routes';
import { deliveriesRoutes } from './features/deliveries/routes';
import { accountingRoutes } from './features/accounting/routes';
import { taxDataRoutes } from './features/accounting/tax-data';
import { bookingWithParcelsRoutes } from './features/shipments/booking-with-parcels.routes';
import { inventoryRoutes } from './features/inventory/routes';
import { shiftsRoutes } from './features/shifts/routes';
import { reportingRoutes } from './features/reporting/routes';
import { customerPerformanceRoutes } from './features/reporting/customer-performance/routes';
import { parcelAnalyticsRoutes } from './features/reporting/parcel-analytics';
import { personalAnalyticsRoutes } from './features/reporting/personal-analytics';
import { reportCatalogRoutes } from './features/reporting/report-catalog';
import { auditReportRoutes } from './features/reporting/audit';
import { auditEvidenceRoutes } from './features/reporting/audit/evidence';
import { auditOperationsRoutes } from './features/reporting/audit/operations';
import { auditRoutes } from './features/audit/routes';
import { hrRoutes } from './features/hr/routes';
import { payrollRoutes } from './features/payroll/routes';
import { rbacRoutes } from './features/rbac/routes';
import { geolocationRoutes } from './features/geolocation/routes';
import { cardsRoutes } from './features/cards/routes';
import { pickupQueuesRoutes } from './features/pickup-queues/routes';
import { companyModulesRoutes } from './features/company-modules/routes';
import { warehousesRoutes } from './features/warehouses/routes';
import { parcelInternalTransfersRoutes } from './features/parcel-internal-transfers/routes';
import { uploadsRoutes } from './features/uploads/routes';
import { moduleWorkspaceRoutes } from './features/module-workspace/routes';
import { communicationRoutes } from './features/communication/routes';
import { customerServiceRoutes } from './features/customer-service/routes';
import { itSupportRoutes } from './features/it-support/routes';
import { helpAssistantRoutes } from './features/help-assistant/routes';
import { executiveInsightsRoutes } from './features/executive-insights/routes';
import { aiChatRoutes } from './features/ai-chat/routes';
import { fleetAnomalyBriefRoutes } from './features/fleet-anomaly-brief/routes';
import { operationsExceptionsBriefRoutes } from './features/operations-exceptions-brief/routes';
import { managementDailyBriefRoutes } from './features/management-daily-brief/routes';
import { procurementRoutes } from './features/procurement/routes';
import { fleetTransportRoutes } from './features/fleet-transport/routes';
import { customerWalletCreditRoutes } from './features/customer-wallet-credit/routes';
import { reconciliationRoutes } from './features/reconciliation/routes';
import { notificationHubRoutes } from './features/notification-hub/routes';
import { parcelCallResendRoutes } from './features/notification-hub';
import { desktopUpdatesRoutes } from './features/desktop-updates/routes';
import { mobileUpdatesRoutes } from './features/mobile-updates/routes';
import { momoRoutes } from './features/momo/routes';
import { selfServicePublicRoutes } from './features/self-service/public.routes';
import { selfServiceAgentRoutes } from './features/self-service/agent.routes';
import { startBookingReferenceCapacityMonitor } from './features/booking-references';
import { publicContactRoutes, customerContactRoutes } from './features/public-contact';
import { publicTrackingRoutes } from './features/public-tracking/public-tracking.routes';
import { receiptReprintRoutes } from './features/receipt-reprint/receipt-reprint.routes';
import { parcelStickerPaymentRoutes } from './features/shipments/parcel-sticker-payment.routes';
import { whatsappMessagingRoutes, whatsappWebhookRoutes } from './features/whatsapp-messaging';
import { digitalReceiptRoutes, publicReceiptRoutes } from './features/digital-receipts';
import { maintenanceRoutes } from './features/maintenance';

export const app = new Elysia()
  .use(swaggerPlugin)
  .use(sentryPlugin)
  // CORS early so preflights succeed
  .use(corsPlugin)
  .use(requestId)
  .use(rateLimit)
  .use(logger)
  .use(auditTrail)
  .use(errorHandler)
  .use(errorMonitorPlugin)
  .use(health)
  .use(publicTrackingRoutes)
  .use(publicContactRoutes)
  .use(receiptReprintRoutes)
  .use(parcelStickerPaymentRoutes)
  .use(whatsappWebhookRoutes)
  .use(publicReceiptRoutes)
  // Mount dev routes BEFORE any catch-all
  .use(isDev ? devMailRoutes : (a: Elysia) => a)
  .group('/v1', (v1) =>
    v1
      .use(api)
      .group('/maintenance', (r) => r.use(maintenanceRoutes))
      .group('/users', (r) => r.use(usersRoutes).use(usersInviteRoutes))
      .group('/branches', (r) => r.use(branchesRoutes))
      .group('/locations', (r) => r.use(locationsRoutes))
      .group('/warehouses', (r) => r.use(warehousesRoutes))
      .group('/customers', (r) => r.use(customersRoutes))
      .group('/customer-messages', (r) => r.use(customerContactRoutes))
      .group('/cards', (r) => r.use(cardsRoutes))
      .group('/uploads', (r) => r.use(uploadsRoutes))
      .group('/cashiers', (r) => r.use(cashiersRoutes))
      .group(
        '/shipments',
        (s) =>
          s
            .group('/bookings', (r) => r.use(bookingsRoutes).use(bookingWithParcelsRoutes))
            .group('/parcels', (r) =>
              r.use(parcelsRoutes).use(parcelSecondReceiverRoutes).use(parcelInformationEditRoutes),
            )
            .group('/parcel-internal-transfers', (r) => r.use(parcelInternalTransfersRoutes))
            .group('/consignments', (r) => r.use(consignmentsRoutes))
            .group('/auto-grouping', (r) => r.use(autoGroupingRoutes)),
        // .group('/shifts', (r) => r.use(shiftManagementRoutes))
        // .group('/shift-management', (r) => r.use(shiftManagementRoutes)),
      )
      .group('/payments', (r) => r.use(paymentsRoutes).use(paymentCalculationRoutes))
      .group('/deliveries', (r) => r.use(deliveriesRoutes))
      .group('/pickup-queues', (r) => r.use(pickupQueuesRoutes))
      .group('/accounting', (r) => r.use(accountingRoutes).use(taxDataRoutes))
      .group('/inventory', (r) => r.use(inventoryRoutes))
      .group('/shifts', (r) => r.use(shiftsRoutes))
      .group('/company-modules', (r) => r.use(companyModulesRoutes))
      .group('/module-workspace', (r) => r.use(moduleWorkspaceRoutes))
      .group('/procurement', (r) => r.use(procurementRoutes))
      .group('/fleet-transport', (r) => r.use(fleetTransportRoutes))
      .group('/customer-wallet-credit', (r) => r.use(customerWalletCreditRoutes))
      .group('/reconciliation', (r) => r.use(reconciliationRoutes))
      .group('/notification-hub', (r) => r.use(notificationHubRoutes).use(parcelCallResendRoutes))
      .group('/whatsapp', (r) => r.use(whatsappMessagingRoutes))
      .group('/digital-receipts', (r) => r.use(digitalReceiptRoutes))
      .group('/momo', (r) => r.use(momoRoutes))
      .group('/self-service', (r) => r.use(selfServicePublicRoutes).use(selfServiceAgentRoutes))
      .group('/desktop-updates', (r) => r.use(desktopUpdatesRoutes))
      .group('/mobile-updates', (r) => r.use(mobileUpdatesRoutes))
      .group('/communication', (r) => r.use(communicationRoutes))
      .group('/customer-service', (r) => r.use(customerServiceRoutes))
      .group('/help-assistant', (r) => r.use(helpAssistantRoutes))
      .group('/executive-insights', (r) => r.use(executiveInsightsRoutes))
      .group('/fleet-anomaly-brief', (r) => r.use(fleetAnomalyBriefRoutes))
      .group('/operations-exceptions-brief', (r) => r.use(operationsExceptionsBriefRoutes))
      .group('/management-daily-brief', (r) => r.use(managementDailyBriefRoutes))
      .group('/ai-chat', (r) => r.use(aiChatRoutes))
      .group('/it-support', (r) => r.use(itSupportRoutes))
      .group('/reports', (r) =>
        r
          .use(reportingRoutes)
          .use(parcelAnalyticsRoutes)
          .use(personalAnalyticsRoutes)
          .use(reportCatalogRoutes)
          .use(customerPerformanceRoutes)
          .use(auditReportRoutes)
          .use(auditEvidenceRoutes)
          .use(auditOperationsRoutes),
      )
      .group('/audit', (r) => r.use(auditRoutes))
      .group('/hr', (r) => r.use(hrRoutes))
      .group('/payroll', (r) => r.use(payrollRoutes))
      .group('/rbac', (r) => r.use(rbacRoutes))
      .group('/geolocation', (r) => r.use(geolocationRoutes)),
  )
  .get('/', () => ({ name: 'vipex-api', version: 'v1' }))
  // Catch-all fallback for unmatched routes inside Elysia
  .all('/*', ({ set, request }) => {
    set.status = HttpStatus.NOT_FOUND;
    const path = new URL(request.url).pathname;
    return {
      error: {
        message: 'Route not found',
        status: HttpStatus.NOT_FOUND,
        path,
      },
    };
  });

startBookingReferenceCapacityMonitor();

export const apiFetch = withRequestAdmission(withDatabaseRequestScope(app.handle));
