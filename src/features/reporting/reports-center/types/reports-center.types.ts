import type { DeliveryPersonOption } from '../../api/reporting.api';
import type { DeliveryFeeCharge, HomeDeliveryStatus } from '@/shared/reporting/home-delivery-fees';
import type { PrintableReportSection } from '../../components/printable-report-document';
import type { CatalogReportKey } from './catalog-report-key';

/** Reports with their own hook in `hooks/reports` (the Reports Center hub offers these). */
export type LiveReportKey =
  | 'employees'
  | 'attendance'
  | 'leave'
  | 'payroll-register'
  | 'payroll-overtime'
  | 'payroll-adjustments'
  | 'payroll-journal-reconciliation'
  | 'customer-statement'
  | 'parcel-status'
  | 'sticker-print-usage'
  | 'delivery-performance'
  | 'shift-revenue'
  | 'branch-profitability'
  | 'credit-exposure'
  | 'customer-credit-aging-detail'
  | 'tobepaid-outstanding'
  | 'tobepaid-collections-reconciliation'
  | 'storage-waivers'
  | 'daily-cash-confirmations'
  | 'expense-by-category';

export type ReportKey = LiveReportKey | CatalogReportKey;

/** Related columns shown as one labelled cell on screen. CSV and print keep every column. */
export interface ReportColumnGroup {
  header: string;
  /** Source headers, in line order. The first is the identifying line and the sort key. */
  fields: readonly string[];
}

export interface ReportSection extends PrintableReportSection {
  groups?: readonly ReportColumnGroup[];
}

export interface ReportSummaryItem {
  label: string;
  value: string;
}

/** What one report hook returns: everything the page, CSV and print need. */
export interface ReportResult {
  title: string;
  description: string;
  generatedAt?: string;
  filters: Array<{ label: string; value: string }>;
  summary: ReportSummaryItem[];
  sections: ReportSection[];
  loading: boolean;
  emptyMessage: string;
  csvFilename: string;
  error?: unknown;
  refetch?: () => void;
}

/** Report parameters. IDs are `null` for "all"; statuses are numbers. */
export interface ReportLoadFilters {
  reportKey: ReportKey;
  branchId: string | null;
  destinationBranchId: string | null;
  departmentId: string | null;
  employeeId: string | null;
  customerId: string | null;
  payrollCycleId: string | null;
  riderUserId: string | null;
  deliveryCashierUserId: string | null;
  from: string;
  to: string;
  employeeStatus: number | null;
  leaveStatus: number | null;
  cashConfirmationStatus: number | null;
  expenseRequestStatus: number | null;
  creditAgingBucket: string | null;
  deliveryStatus: HomeDeliveryStatus | null;
  feeCharge: DeliveryFeeCharge | null;
  employeeSearch: string;
}

export interface ReportAccess {
  employees: boolean;
  attendance: boolean;
  leave: boolean;
  payrollRegister: boolean;
  payrollInputs: boolean;
  payrollJournalReconciliation: boolean;
  customers: boolean;
  parcelStatusSummary: boolean;
  stickerPrintUsage: boolean;
  deliveryPerformance: boolean;
  shiftRevenue: boolean;
  branchProfitability: boolean;
  creditExposure: boolean;
  customerCreditAgingDetail: boolean;
  toBePaidOutstanding: boolean;
  toBePaidCollectionsReconciliation: boolean;
  accountingReports: boolean;
}

export interface ReportOption {
  id: string;
  name: string;
}

export interface ReportOptions {
  branches: ReportOption[];
  departments: ReportOption[];
  employees: ReportOption[];
  payrollCycles: ReportOption[];
  customers: ReportOption[];
  riders: DeliveryPersonOption[];
  deliveryCashiers: DeliveryPersonOption[];
  deliveryOptionsLoading?: boolean;
  retryDeliveryOptions?: () => void;
}

/** Input to every report hook. */
export interface ReportContext {
  /** Filters of the last Load, or `null` until the report is loaded. */
  applied: ReportLoadFilters | null;
  /** Filters as currently chosen (labels on screen and in print). */
  draft: ReportLoadFilters;
  access: ReportAccess;
  options: ReportOptions;
}

export type ReportHook = (context: ReportContext) => ReportResult;
