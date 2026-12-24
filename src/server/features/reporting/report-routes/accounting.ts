import { Elysia, t } from 'elysia';
import { UUID } from '@/server/schemas/common';
import {
  authPlugin,
  requireAuth,
  requireModuleEnabled,
  requirePermissions,
} from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  getBranchProfitabilityReportSvc,
  getCreditExposureReportSvc,
  getCustomerCreditAgingDetailReportSvc,
  getDailyCashConfirmationReportSvc,
  getExpenseByCategoryReportSvc,
  getOutstandingToBePaidReportSvc,
  getPayrollJournalReconciliationReportSvc,
  getStorageWaiverFinancialReportSvc,
  getToBePaidCollectionsReconciliationReportSvc,
} from '../service';

export const accountingReportRoutes = new Elysia({ name: 'reporting-accounting' })
  .use(authPlugin)
  .get(
    '/accounting/storage-waivers',
    async ({ user, query }) =>
      getStorageWaiverFinancialReportSvc({
        companyId: user!.companyId!,
        branchId: query.branchId ?? null,
        from: query.from,
        to: query.to,
      }),
    {
      query: t.Object({
        branchId: t.Optional(UUID),
        from: t.String({ format: 'date' }),
        to: t.String({ format: 'date' }),
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('accounting'),
        requirePermissions(PermissionKeys.CanReadAccounting),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Storage waiver financial report',
        operationId: 'getStorageWaiverFinancialReport',
      },
    },
  )
  .get(
    '/daily-cash-confirmations',
    async ({ user, query }) =>
      getDailyCashConfirmationReportSvc({
        companyId: user!.companyId!,
        branchId: query.branchId ?? null,
        from: query.from,
        to: query.to,
        status: query.status ?? null,
      }),
    {
      query: t.Object({
        branchId: t.Optional(UUID),
        from: t.String({ format: 'date' }),
        to: t.String({ format: 'date' }),
        status: t.Optional(t.Number()),
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('accounting'),
        requirePermissions(PermissionKeys.CanReadAccounting),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Daily cash confirmations report',
        operationId: 'getDailyCashConfirmationReport',
      },
    },
  )
  .get(
    '/expense-by-category',
    async ({ user, query }) =>
      getExpenseByCategoryReportSvc({
        companyId: user!.companyId!,
        branchId: query.branchId ?? null,
        from: query.from,
        to: query.to,
        status: query.status ?? null,
      }),
    {
      query: t.Object({
        branchId: t.Optional(UUID),
        from: t.String({ format: 'date' }),
        to: t.String({ format: 'date' }),
        status: t.Optional(t.Number()),
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('accounting'),
        requirePermissions(PermissionKeys.CanReadAccounting),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Expense by category report',
        operationId: 'getExpenseByCategoryReport',
      },
    },
  )
  .get(
    '/payroll-journal-reconciliation',
    async ({ user, query }) =>
      getPayrollJournalReconciliationReportSvc({
        companyId: user!.companyId!,
        payrollCycleId: query.payrollCycleId,
      }),
    {
      query: t.Object({
        payrollCycleId: UUID,
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('payroll'),
        requireModuleEnabled('accounting'),
        requirePermissions(PermissionKeys.CanReadAccounting, PermissionKeys.CanReadPayrollRun),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Payroll journal reconciliation report',
        operationId: 'getPayrollJournalReconciliationReport',
      },
    },
  )

  .get(
    '/branch-profitability',
    async ({ user, query }) =>
      getBranchProfitabilityReportSvc({
        companyId: user!.companyId!,
        branchId: query.branchId ?? null,
        from: query.from,
        to: query.to,
      }),
    {
      query: t.Object({
        branchId: t.Optional(UUID),
        from: t.String({ format: 'date' }),
        to: t.String({ format: 'date' }),
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('accounting'),
        requirePermissions(PermissionKeys.CanViewReportBranchProfitSummary),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Branch profitability report',
        operationId: 'getBranchProfitabilityReport',
      },
    },
  )
  .get(
    '/credit-exposure',
    async ({ user, query }) =>
      getCreditExposureReportSvc({
        companyId: user!.companyId!,
        branchId: query.branchId ?? null,
        agingBucket: query.agingBucket ?? null,
      }),
    {
      query: t.Object({
        branchId: t.Optional(UUID),
        agingBucket: t.Optional(t.String()),
      }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanViewReportCustomersCreditSummary),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Credit exposure report',
        operationId: 'getCreditExposureReport',
      },
    },
  )
  .get(
    '/customer-credit-aging-detail',
    async ({ user, query }) =>
      getCustomerCreditAgingDetailReportSvc({
        companyId: user!.companyId!,
        customerId: query.customerId ?? null,
        agingBucket: query.agingBucket ?? null,
        from: query.from ?? null,
        to: query.to ?? null,
      }),
    {
      query: t.Object({
        customerId: t.Optional(UUID),
        agingBucket: t.Optional(t.String()),
        from: t.Optional(t.String({ format: 'date' })),
        to: t.Optional(t.String({ format: 'date' })),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanViewReportCustomersAging)],
      detail: {
        tags: ['Reporting'],
        summary: 'Customer credit aging detail report',
        operationId: 'getCustomerCreditAgingDetailReport',
      },
    },
  )
  .get(
    '/tobepaid-outstanding',
    async ({ user, query }) =>
      getOutstandingToBePaidReportSvc({
        companyId: user!.companyId!,
        sourceBranchId: query.sourceBranchId ?? null,
        destinationBranchId: query.destinationBranchId ?? null,
        from: query.from ?? null,
        to: query.to ?? null,
      }),
    {
      query: t.Object({
        sourceBranchId: t.Optional(UUID),
        destinationBranchId: t.Optional(UUID),
        from: t.Optional(t.String({ format: 'date' })),
        to: t.Optional(t.String({ format: 'date' })),
      }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanViewReportCashToBePaidOutstanding),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Outstanding to-be-paid report',
        operationId: 'getOutstandingToBePaidReport',
      },
    },
  )
  .get(
    '/tobepaid-collections-reconciliation',
    async ({ user, query }) =>
      getToBePaidCollectionsReconciliationReportSvc({
        companyId: user!.companyId!,
        sourceBranchId: query.sourceBranchId ?? null,
        destinationBranchId: query.destinationBranchId ?? null,
        from: query.from ?? null,
        to: query.to ?? null,
      }),
    {
      query: t.Object({
        sourceBranchId: t.Optional(UUID),
        destinationBranchId: t.Optional(UUID),
        from: t.Optional(t.String({ format: 'date' })),
        to: t.Optional(t.String({ format: 'date' })),
      }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanViewReportCashToBePaidCollectionsReconciliation),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'To-be-paid collections reconciliation report',
        operationId: 'getToBePaidCollectionsReconciliationReport',
      },
    },
  );
