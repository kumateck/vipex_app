import type { SubItem } from './types';

/** Report pages that exist. Menu entries for other report URLs are hidden until the page ships. */

const IMPLEMENTED_STANDALONE_REPORT_URLS = new Set<string>([
  '/reports/financial/trial-balance',
  '/reports/financial/account-statement',
  '/reports/financial/income-statement',
  '/reports/financial/profit-loss',
  '/reports/financial/balance-sheet',
  '/reports/financial/cash-flow',
  '/reports/financial/general-ledger',
  '/reports/financial/journal-listing',
  '/reports/financial/account-activity',
  '/reports/branch/monthly-summary',
  '/reports/branch/profit-summary',
  '/reports/payroll/register-employee',
  '/reports/payroll/earnings',
  '/reports/payroll/deductions',
  '/reports/payroll/overtime',
  '/reports/payroll/journal-posting',
  '/reports/hr/master-list',
  '/reports/attendance/daily',
  '/reports/leave/requests',
  '/reports/expenses/by-category',
  '/reports/cash/daily-confirmation',
  '/reports/customers/statement',
  '/reports/customers/credit-summary',
  '/reports/customers/aging',
  '/reports/parcels/register',
  '/reports/parcels/analytics',
  '/reports/parcels/delivered',
  '/reports/transfers/pending',
  '/reports/transfers/acknowledged',
  '/reports/cashier/shifts',
  '/reports/cashier/revenue',
  '/reports/audit/evidence',
  '/reports/audit/user',
  '/reports/audit/module',
  '/reports/audit/entity',
  '/reports/audit/suspicious',
  '/reports/audit/deleted',
  '/reports/audit/roles',
  '/reports/attendance/absence',
  '/reports/attendance/late',
  '/reports/attendance/monthly',
  '/reports/attendance/worked-hours',
  '/reports/branch/expense',
  '/reports/branch/payroll-cost',
  '/reports/branch/revenue',
  '/reports/cash/overage',
  '/reports/cash/shortage',
  '/reports/cash/variance',
  '/reports/cashier/closed-shifts',
  '/reports/cashier/variance',
  '/reports/cashier/open-shifts',
  '/reports/cashier/payment-mix',
  '/reports/cashier/summary',
  '/reports/consignments/dispatch',
  '/reports/consignments/manifest',
  '/reports/consignments/receiving',
  '/reports/consignments/summary',
  '/reports/customers/inactive',
  '/reports/customers/master-list',
  '/reports/customers/overdue',
  '/reports/customers/payments',
  '/reports/customers/top',
  '/reports/customers/transactions',
  '/reports/expenses/approved',
  '/reports/expenses/paid',
  '/reports/expenses/requests',
  '/reports/expenses/unpaid',
  '/reports/hr/by-department',
  '/reports/hr/by-job-title',
  '/reports/hr/by-status',
  '/reports/hr/confirmed',
  '/reports/hr/contact-list',
  '/reports/hr/hierarchy',
  '/reports/hr/new-hires',
  '/reports/hr/profile-sheet',
  '/reports/hr/terminated',
  '/reports/inventory/adjustments',
  '/reports/inventory/by-location',
  '/reports/inventory/low-stock',
  '/reports/inventory/movement',
  '/reports/inventory/products',
  '/reports/inventory/stock-levels',
  '/reports/inventory/transfers',
  '/reports/leave/by-employee',
  '/reports/leave/calendar',
  '/reports/leave/status',
  '/reports/parcels/aging',
  '/reports/parcels/bookings',
  '/reports/parcels/daily-audit',
  '/reports/parcels/failed',
  '/reports/parcels/in-transit-in',
  '/reports/parcels/in-transit-out',
  '/reports/parcels/tracking',
  '/reports/parcels/uncollected',
  '/reports/payroll/bank-schedule',
  '/reports/payroll/cash-schedule',
  '/reports/payroll/comparison',
  '/reports/payroll/cycle-summary',
  '/reports/payroll/gross-to-net',
  '/reports/payroll/momo-schedule',
  '/reports/payroll/payslip',
  '/reports/payroll/register-branch',
  '/reports/payroll/register-department',
  '/reports/transfers/internal',
]);

export function isImplementedReportUrl(url?: string) {
  if (!url) return true;
  if (!url.startsWith('/reports/')) return true;
  return IMPLEMENTED_STANDALONE_REPORT_URLS.has(url);
}

export function filterSubItems(items?: SubItem[]): SubItem[] | undefined {
  if (!items?.length) return items;
  const filtered: SubItem[] = [];
  for (const item of items) {
    const nextChildren = filterSubItems(item.children);
    const keepByUrl = isImplementedReportUrl(item.url);
    const hasChildren = Boolean(nextChildren?.length);
    if (!keepByUrl && !hasChildren) continue;
    filtered.push({ ...item, children: nextChildren });
  }
  return filtered.length ? filtered : undefined;
}
