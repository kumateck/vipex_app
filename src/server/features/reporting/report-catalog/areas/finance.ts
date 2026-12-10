import { sql, type SQL } from 'drizzle-orm';
import { AccountClass, ExpenseRequestStatus, PayrollItemType } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { branchIs, stamp, within } from '../sql';
import type { CatalogReportDefinition, CatalogScope } from '../types';

/** Expense requests; `range` is the timestamp the date range applies to. */
function expenseRequests(scope: CatalogScope, statusWhere: SQL, range: SQL = sql`x.created_at`) {
  return sql`
    SELECT ${stamp(sql`x.created_at`)} AS "createdAt", x.reference_no AS "referenceNo",
      x.status::int AS "status", x.funding_source::int AS "fundingSource",
      x.amount_psw::float8 AS "amountPsw", x.purpose, b.name AS "branchName",
      c.code AS "categoryCode", c.name AS "categoryName", ru.fullname AS "requestedBy",
      au.fullname AS "approvedBy", pu.fullname AS "paidBy", ${stamp(sql`x.paid_at`)} AS "paidAt",
      ${stamp(sql`x.posted_at`)} AS "postedAt", x.rejection_reason AS "rejectionReason"
    FROM expense_requests x
    LEFT JOIN branches b ON b.id = x.branch_id
    LEFT JOIN expense_categories c ON c.id = x.expense_category_id
    LEFT JOIN users ru ON ru.id = x.requested_by_user_id
    LEFT JOIN users au ON au.id = x.approved_by_user_id
    LEFT JOIN users pu ON pu.id = x.paid_by_user_id
    WHERE x.company_id = ${scope.companyId} ${within(range, scope)}
      ${branchIs(sql`x.branch_id`, scope)} ${statusWhere}
    ORDER BY ${range}, x.id`;
}

/**
 * Ledger totals per branch and account for one account class: the journal lines the live Branch
 * Profit Summary reads, signed the same way (income credit-normal, expense debit-normal).
 */
function ledgerByBranch(scope: CatalogScope, accountClass: number) {
  const signed =
    accountClass === AccountClass.EXPENSE
      ? sql`sum(l.debit_psw - l.credit_psw)`
      : sql`sum(l.credit_psw - l.debit_psw)`;
  return sql`
    SELECT coalesce(b.name, 'Unassigned') AS "branchName", a.code AS "accountCode",
      a.name AS "accountName", count(*)::int AS "lines", ${signed}::float8 AS "amountPsw"
    FROM journal_lines l
    JOIN journal_entries je ON je.id = l.entry_id
    JOIN chart_of_accounts a ON a.id = l.account_id
    LEFT JOIN branches b ON b.id = l.branch_id
    WHERE l.company_id = ${scope.companyId} AND a.account_class = ${accountClass}
      AND je.entry_date >= ${scope.from!.toISOString().slice(0, 10)}::date
      AND je.entry_date < ${scope.until!.toISOString().slice(0, 10)}::date
      ${branchIs(sql`l.branch_id`, scope)}
    GROUP BY b.name, a.code, a.name
    ORDER BY 1, 2`;
}

/** Gross pay and employer contributions per branch for the cycle's latest run. */
function payrollCost(scope: CatalogScope) {
  return sql`
    SELECT coalesce(b.name, 'Unassigned') AS "branchName", count(*)::int AS "employees",
      sum(pre.gross_pay_psw)::float8 AS "grossPsw", sum(pre.net_pay_psw)::float8 AS "netPsw",
      sum(pre.total_deductions_psw)::float8 AS "deductionsPsw",
      coalesce(sum((SELECT sum(i.amount_psw) FROM payroll_run_items i
        WHERE i.payroll_run_employee_id = pre.id
          AND i.item_type = ${PayrollItemType.EMPLOYER_CONTRIBUTION})), 0)::float8 AS "employerPsw"
    FROM payroll_run_employees pre
    LEFT JOIN branches b ON b.id = pre.branch_id_snapshot
    WHERE pre.company_id = ${scope.companyId} AND pre.payroll_run_id = (
      SELECT r.id FROM payroll_runs r
      WHERE r.company_id = ${scope.companyId} AND r.payroll_period_id = ${scope.payrollCycleId}
      ORDER BY r.created_at DESC, r.id DESC LIMIT 1)
      ${branchIs(sql`pre.branch_id_snapshot`, scope)}
    GROUP BY b.name
    ORDER BY 1`;
}

const S = ExpenseRequestStatus;
const accounting = (
  key: string,
  summary: string,
  permission: string,
  query: CatalogReportDefinition['query'],
): CatalogReportDefinition => ({
  key,
  summary,
  permission,
  query,
  module: 'accounting',
  dated: true,
});

export const FINANCE_CATALOG_REPORTS: CatalogReportDefinition[] = [
  accounting(
    'expenses-requests',
    'Expense requests created in a date range',
    PermissionKeys.CanViewReportExpensesRequests,
    (s) => expenseRequests(s, sql``),
  ),
  accounting(
    'expenses-approved',
    'Approved expense requests (approved, paid or posted) created in a date range',
    PermissionKeys.CanViewReportExpensesApproved,
    (s) => expenseRequests(s, sql` AND x.status IN (${S.APPROVED}, ${S.PAID}, ${S.POSTED})`),
  ),
  accounting(
    'expenses-paid',
    'Expenses paid in a date range',
    PermissionKeys.CanViewReportExpensesPaid,
    (s) => expenseRequests(s, sql` AND x.status IN (${S.PAID}, ${S.POSTED})`, sql`x.paid_at`),
  ),
  accounting(
    'expenses-unpaid',
    'Approved expense requests not yet paid',
    PermissionKeys.CanViewReportExpensesUnpaid,
    (s) => expenseRequests(s, sql` AND x.status = ${S.APPROVED}`),
  ),
  accounting(
    'branch-revenue',
    'Income per branch and account from the ledger',
    PermissionKeys.CanViewReportBranchRevenue,
    (s) => ledgerByBranch(s, AccountClass.INCOME),
  ),
  accounting(
    'branch-expense',
    'Expenses per branch and account from the ledger',
    PermissionKeys.CanViewReportBranchExpense,
    (s) => ledgerByBranch(s, AccountClass.EXPENSE),
  ),
  {
    key: 'branch-payroll-cost',
    summary: 'Payroll cost per branch for a payroll cycle',
    permission: PermissionKeys.CanViewReportBranchPayrollCost,
    module: 'payroll',
    required: ['payrollCycleId'],
    query: payrollCost,
  },
];
