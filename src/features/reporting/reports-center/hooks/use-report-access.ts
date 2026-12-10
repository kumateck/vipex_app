import { useMemo } from 'react';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import { CATALOG_REPORT_DEFS, isCatalogReport } from '../catalog';
import type { LiveReportKey, ReportAccess, ReportKey } from '../types/reports-center.types';

/** Which reports the signed-in user may run, from their permissions. */
export function useReportAccess(initialReport: ReportKey, standalone: boolean) {
  const permissions = useAuthStore((state) => state.user?.permissions);

  const access = useMemo<ReportAccess>(() => {
    const has = (key: string) => (permissions ?? []).includes(key);
    return {
      employees: has(PermissionKeys.CanListEmployees),
      attendance: has(PermissionKeys.CanListAttendance),
      leave: has(PermissionKeys.CanListLeaveRequests),
      payrollRegister: has(PermissionKeys.CanReadPayrollRun),
      payrollInputs: has(PermissionKeys.CanReadPayrollInputs),
      payrollJournalReconciliation:
        has(PermissionKeys.CanReadPayrollRun) && has(PermissionKeys.CanReadAccounting),
      customers: has(PermissionKeys.CanReadCustomers),
      parcelStatusSummary: has(PermissionKeys.CanViewReportParcelsStatusSummary),
      stickerPrintUsage: has(PermissionKeys.CanViewReportStickerPrintUsage),
      deliveryPerformance: has(PermissionKeys.CanViewReportParcelsDeliveryPerformance),
      shiftRevenue: has(PermissionKeys.CanViewReportCashierRevenue),
      branchProfitability: has(PermissionKeys.CanViewReportBranchProfitSummary),
      creditExposure: has(PermissionKeys.CanViewReportCustomersCreditSummary),
      customerCreditAgingDetail: has(PermissionKeys.CanViewReportCustomersAging),
      toBePaidOutstanding: has(PermissionKeys.CanViewReportCashToBePaidOutstanding),
      toBePaidCollectionsReconciliation: has(
        PermissionKeys.CanViewReportCashToBePaidCollectionsReconciliation,
      ),
      accountingReports: has(PermissionKeys.CanReadAccounting),
    };
  }, [permissions]);

  const availableReports = useMemo<ReportKey[]>(() => {
    const all = (
      [
        access.employees ? 'employees' : null,
        access.attendance ? 'attendance' : null,
        access.leave ? 'leave' : null,
        access.payrollRegister ? 'payroll-register' : null,
        access.payrollInputs ? 'payroll-overtime' : null,
        access.payrollInputs ? 'payroll-adjustments' : null,
        access.payrollJournalReconciliation ? 'payroll-journal-reconciliation' : null,
        access.customers ? 'customer-statement' : null,
        access.parcelStatusSummary ? 'parcel-status' : null,
        access.stickerPrintUsage ? 'sticker-print-usage' : null,
        access.deliveryPerformance ? 'delivery-performance' : null,
        access.shiftRevenue ? 'shift-revenue' : null,
        access.branchProfitability ? 'branch-profitability' : null,
        access.creditExposure ? 'credit-exposure' : null,
        access.customerCreditAgingDetail ? 'customer-credit-aging-detail' : null,
        access.toBePaidOutstanding ? 'tobepaid-outstanding' : null,
        access.toBePaidCollectionsReconciliation ? 'tobepaid-collections-reconciliation' : null,
        access.accountingReports ? 'storage-waivers' : null,
        access.accountingReports ? 'daily-cash-confirmations' : null,
        access.accountingReports ? 'expense-by-category' : null,
      ] as const
    ).filter((key): key is LiveReportKey => key !== null);
    if (!standalone) return all;
    if (isCatalogReport(initialReport)) {
      const allowed = (permissions ?? []).includes(CATALOG_REPORT_DEFS[initialReport].permission);
      return allowed ? [initialReport] : [];
    }
    return all.filter((key) => key === initialReport);
  }, [access, initialReport, permissions, standalone]);

  return { access, availableReports };
}
