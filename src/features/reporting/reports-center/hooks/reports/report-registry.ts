import { isCatalogReport, useCatalogReport } from '../../catalog';
import type { LiveReportKey, ReportHook, ReportKey } from '../../types/reports-center.types';
import {
  useCustomerCreditAgingDetailReport,
  useCreditExposureReport,
  useCustomerStatementReport,
} from './use-customer-reports';
import {
  useDailyCashConfirmationsReport,
  useExpenseByCategoryReport,
} from './use-expense-cash-reports';
import { useDeliveryPerformanceReport } from './use-delivery-performance-report';
import { useAttendanceReport, useEmployeesReport, useLeaveReport } from './use-hr-reports';
import { useParcelStatusReport, useStickerPrintUsageReport } from './use-parcel-reports';
import {
  usePayrollAdjustmentsReport,
  usePayrollJournalReconciliationReport,
  usePayrollOvertimeReport,
  usePayrollRegisterReport,
} from './use-payroll-reports';
import {
  useBranchProfitabilityReport,
  useShiftRevenueReport,
  useStorageWaiversReport,
} from './use-revenue-reports';
import {
  useToBePaidCollectionsReconciliationReport,
  useToBePaidOutstandingReport,
} from './use-tobepaid-reports';

/**
 * The hook that loads and shapes each report. The page mounts one report at a time (keyed by
 * report), so each hook runs only while its report is open.
 */
const LIVE_REPORT_HOOKS: Record<LiveReportKey, ReportHook> = {
  employees: useEmployeesReport,
  attendance: useAttendanceReport,
  leave: useLeaveReport,
  'payroll-register': usePayrollRegisterReport,
  'payroll-overtime': usePayrollOvertimeReport,
  'payroll-adjustments': usePayrollAdjustmentsReport,
  'payroll-journal-reconciliation': usePayrollJournalReconciliationReport,
  'customer-statement': useCustomerStatementReport,
  'parcel-status': useParcelStatusReport,
  'sticker-print-usage': useStickerPrintUsageReport,
  'delivery-performance': useDeliveryPerformanceReport,
  'shift-revenue': useShiftRevenueReport,
  'branch-profitability': useBranchProfitabilityReport,
  'credit-exposure': useCreditExposureReport,
  'customer-credit-aging-detail': useCustomerCreditAgingDetailReport,
  'tobepaid-outstanding': useToBePaidOutstandingReport,
  'tobepaid-collections-reconciliation': useToBePaidCollectionsReconciliationReport,
  'storage-waivers': useStorageWaiversReport,
  'daily-cash-confirmations': useDailyCashConfirmationsReport,
  'expense-by-category': useExpenseByCategoryReport,
};

/** The hook of a report; every catalog report shares `useCatalogReport`. */
export function reportHook(key: ReportKey): ReportHook {
  return isCatalogReport(key) ? useCatalogReport : LIVE_REPORT_HOOKS[key];
}
