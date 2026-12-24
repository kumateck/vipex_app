import type { LiveReportKey } from '../types/reports-center.types';

/** A report parameter control. `label` overrides the default (e.g. "Source branch"). */
export type ReportFilterField =
  | { kind: 'branch'; label?: string }
  | { kind: 'destinationBranch' }
  | { kind: 'department' }
  | { kind: 'employee' }
  | { kind: 'employeeStatus' }
  | { kind: 'employeeSearch' }
  | { kind: 'leaveStatus' }
  | { kind: 'payrollCycle' }
  | { kind: 'customer'; required: boolean }
  | { kind: 'rider' }
  | { kind: 'deliveryCashier' }
  | { kind: 'cashConfirmationStatus' }
  | { kind: 'expenseRequestStatus' }
  | { kind: 'creditAgingBucket' }
  | { kind: 'deliveryStatus' }
  | { kind: 'feeCharge' }
  /** `presets` adds one-click Today / Yesterday / This month / Last month buttons. */
  | { kind: 'dateRange'; presets?: boolean };

const BRANCH = { kind: 'branch' } as const;
const DATES = { kind: 'dateRange' } as const;
const CYCLE = [{ kind: 'payrollCycle' }] as const;
const ROUTE = [
  { kind: 'branch', label: 'Source branch' },
  { kind: 'destinationBranch' },
  DATES,
] as const;

/** Parameters each report offers, in display order (same set as before the redesign). */
export const REPORT_FILTER_FIELDS: Record<LiveReportKey, readonly ReportFilterField[]> = {
  employees: [
    { kind: 'employeeSearch' },
    BRANCH,
    { kind: 'department' },
    { kind: 'employeeStatus' },
  ],
  attendance: [{ kind: 'employee' }, BRANCH, DATES],
  leave: [{ kind: 'employee' }, { kind: 'leaveStatus' }, DATES],
  'payroll-register': CYCLE,
  'payroll-overtime': CYCLE,
  'payroll-adjustments': CYCLE,
  'payroll-journal-reconciliation': CYCLE,
  'customer-statement': [{ kind: 'customer', required: true }, DATES],
  'parcel-status': [BRANCH, DATES],
  'sticker-print-usage': [BRANCH, DATES],
  'delivery-performance': [
    { kind: 'branch', label: 'Destination branch' },
    { kind: 'rider' },
    { kind: 'deliveryCashier' },
    DATES,
  ],
  'shift-revenue': [BRANCH, DATES],
  'branch-profitability': [BRANCH, DATES],
  'credit-exposure': [{ kind: 'creditAgingBucket' }],
  'customer-credit-aging-detail': [
    { kind: 'customer', required: false },
    { kind: 'creditAgingBucket' },
    DATES,
  ],
  'tobepaid-outstanding': ROUTE,
  'tobepaid-collections-reconciliation': ROUTE,
  'storage-waivers': [BRANCH, DATES],
  'daily-cash-confirmations': [BRANCH, { kind: 'cashConfirmationStatus' }, DATES],
  'expense-by-category': [BRANCH, { kind: 'expenseRequestStatus' }, DATES],
};
