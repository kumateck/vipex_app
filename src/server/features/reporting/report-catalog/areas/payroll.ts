import { sql, type SQL } from 'drizzle-orm';
import { PayrollItemType } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { branchIs, day, equalsIf } from '../sql';
import type { CatalogReportDefinition, CatalogScope } from '../types';

/** The cycle's latest payroll run: the same run the live Payroll Register reads. */
const latestRun = (scope: CatalogScope, cycleId: SQL = sql`${scope.payrollCycleId}`) => sql`(
  SELECT r.id FROM payroll_runs r
  WHERE r.company_id = ${scope.companyId} AND r.payroll_period_id = ${cycleId}
  ORDER BY r.created_at DESC, r.id DESC LIMIT 1)`;

const employeeColumns = sql`
  pre.id AS "runEmployeeId", pre.employee_number_snapshot AS "employeeNumber",
  pre.employee_name_snapshot AS "employeeName", b.name AS "branchName",
  pre.department_name_snapshot AS "departmentName", pre.job_title_name_snapshot AS "jobTitleName",
  pre.base_pay_psw::float8 AS "basePsw", pre.gross_pay_psw::float8 AS "grossPsw",
  pre.total_deductions_psw::float8 AS "deductionsPsw", pre.net_pay_psw::float8 AS "netPsw",
  pre.currency_code AS "currencyCode"`;

/** One row per employee in the cycle's latest run. */
function runEmployees(scope: CatalogScope, extraColumns: SQL = sql``, extraWhere: SQL = sql``) {
  return sql`
    SELECT ${employeeColumns} ${extraColumns}
    FROM payroll_run_employees pre
    LEFT JOIN branches b ON b.id = pre.branch_id_snapshot
    LEFT JOIN employees e ON e.id = pre.employee_id
    WHERE pre.company_id = ${scope.companyId} AND pre.payroll_run_id = ${latestRun(scope)}
      ${branchIs(sql`pre.branch_id_snapshot`, scope)} ${extraWhere}
    ORDER BY pre.employee_name_snapshot, pre.id`;
}

/** Employees paid by one method, with the account details the payment needs. */
function paymentSchedule(scope: CatalogScope, method: string, columns: SQL) {
  return runEmployees(
    scope,
    sql`, ${columns}`,
    method === 'cash'
      ? sql` AND (e.payment_method IS NULL OR e.payment_method = 'cash')`
      : sql` AND e.payment_method = ${method}`,
  );
}

/** One row per payroll item (earning, deduction, employer contribution) per employee. */
function runItems(scope: CatalogScope) {
  return sql`
    SELECT pre.employee_number_snapshot AS "employeeNumber",
      pre.employee_name_snapshot AS "employeeName", b.name AS "branchName",
      pre.gross_pay_psw::float8 AS "grossPsw", pre.net_pay_psw::float8 AS "netPsw",
      pre.base_pay_psw::float8 AS "basePsw",
      i.item_type::int AS "itemType", i.code, i.name, i.amount_psw::float8 AS "amountPsw"
    FROM payroll_run_employees pre
    JOIN payroll_run_items i ON i.payroll_run_employee_id = pre.id
    LEFT JOIN branches b ON b.id = pre.branch_id_snapshot
    WHERE pre.company_id = ${scope.companyId} AND pre.payroll_run_id = ${latestRun(scope)}
      ${branchIs(sql`pre.branch_id_snapshot`, scope)}
      ${equalsIf(sql`pre.employee_id`, scope.employeeId)}
    ORDER BY pre.employee_name_snapshot, pre.id, i.item_type, i.code`;
}

/** The selected cycle and the one before it in the same payroll group, per employee. */
function comparison(scope: CatalogScope) {
  const previous = sql`(
    SELECT p.id FROM payroll_periods p
    JOIN payroll_periods cur ON cur.id = ${scope.payrollCycleId}
    WHERE p.company_id = ${scope.companyId} AND p.payroll_group_id = cur.payroll_group_id
      AND p.period_start < cur.period_start
    ORDER BY p.period_start DESC, p.id DESC LIMIT 1)`;
  const side = (run: SQL) => sql`
    SELECT pre.employee_id, pre.employee_number_snapshot, pre.employee_name_snapshot,
      pre.branch_id_snapshot, pre.gross_pay_psw, pre.net_pay_psw
    FROM payroll_run_employees pre
    WHERE pre.company_id = ${scope.companyId} AND pre.payroll_run_id = ${run}
      ${branchIs(sql`pre.branch_id_snapshot`, scope)}`;
  return sql`
    SELECT coalesce(c.employee_number_snapshot, p.employee_number_snapshot) AS "employeeNumber",
      coalesce(c.employee_name_snapshot, p.employee_name_snapshot) AS "employeeName",
      b.name AS "branchName",
      (SELECT name FROM payroll_periods WHERE id = ${previous}) AS "previousCycleName",
      p.gross_pay_psw::float8 AS "previousGrossPsw", c.gross_pay_psw::float8 AS "currentGrossPsw",
      p.net_pay_psw::float8 AS "previousNetPsw", c.net_pay_psw::float8 AS "currentNetPsw"
    FROM (${side(latestRun(scope))}) c
    FULL OUTER JOIN (${side(latestRun(scope, previous))}) p ON p.employee_id = c.employee_id
    LEFT JOIN branches b ON b.id = coalesce(c.branch_id_snapshot, p.branch_id_snapshot)
    ORDER BY 2`;
}

/** Totals per payroll item code across the cycle. */
function cycleSummary(scope: CatalogScope) {
  return sql`
    SELECT p.name AS "cycleName", ${day(sql`p.period_start`)} AS "periodStart",
      ${day(sql`p.period_end`)} AS "periodEnd", ${day(sql`p.payment_date`)} AS "paymentDate",
      i.item_type::int AS "itemType", i.code, i.name,
      count(DISTINCT pre.id)::int AS "employees", sum(i.amount_psw)::float8 AS "amountPsw"
    FROM payroll_run_employees pre
    JOIN payroll_run_items i ON i.payroll_run_employee_id = pre.id
    JOIN payroll_periods p ON p.id = ${scope.payrollCycleId}
    WHERE pre.company_id = ${scope.companyId} AND pre.payroll_run_id = ${latestRun(scope)}
      ${branchIs(sql`pre.branch_id_snapshot`, scope)}
    GROUP BY p.name, p.period_start, p.period_end, p.payment_date, i.item_type, i.code, i.name
    ORDER BY i.item_type, i.code`;
}

/** One employee's payslip: their run line, payslip number and items. */
function payslip(scope: CatalogScope) {
  return sql`
    SELECT ${employeeColumns}, ps.payslip_number AS "payslipNumber",
      ${day(sql`ps.issued_at`)} AS "issuedAt", per.name AS "cycleName",
      ${day(sql`per.period_start`)} AS "periodStart", ${day(sql`per.period_end`)} AS "periodEnd",
      i.item_type::int AS "itemType", i.code, i.name, i.amount_psw::float8 AS "amountPsw"
    FROM payroll_run_employees pre
    JOIN payroll_periods per ON per.id = ${scope.payrollCycleId}
    LEFT JOIN branches b ON b.id = pre.branch_id_snapshot
    LEFT JOIN payslips ps ON ps.payroll_run_employee_id = pre.id
    LEFT JOIN payroll_run_items i ON i.payroll_run_employee_id = pre.id
      AND i.item_type IN (${PayrollItemType.EARNING}, ${PayrollItemType.DEDUCTION})
    WHERE pre.company_id = ${scope.companyId} AND pre.payroll_run_id = ${latestRun(scope)}
      AND pre.employee_id = ${scope.employeeId} ${branchIs(sql`pre.branch_id_snapshot`, scope)}
    ORDER BY i.item_type, i.code`;
}

const CYCLE = ['payrollCycleId'] as const;
const payroll = (
  key: string,
  summary: string,
  permission: string,
  query: CatalogReportDefinition['query'],
  required: CatalogReportDefinition['required'] = CYCLE,
): CatalogReportDefinition => ({ key, summary, permission, module: 'payroll', query, required });

export const PAYROLL_CATALOG_REPORTS: CatalogReportDefinition[] = [
  payroll(
    'payroll-register-branch',
    'Payroll register totals by branch',
    PermissionKeys.CanViewReportPayrollRegisterBranch,
    (s) => runEmployees(s),
  ),
  payroll(
    'payroll-register-department',
    'Payroll register totals by department',
    PermissionKeys.CanViewReportPayrollRegisterDepartment,
    (s) => runEmployees(s),
  ),
  payroll(
    'payroll-cycle-summary',
    'Payroll cycle totals by item',
    PermissionKeys.CanViewReportPayrollCycleSummary,
    cycleSummary,
  ),
  payroll(
    'payroll-gross-to-net',
    'Gross to net pay per employee, by payroll item',
    PermissionKeys.CanViewReportPayrollGrossToNet,
    runItems,
  ),
  payroll(
    'payroll-payslip',
    'Payslip of one employee for a payroll cycle',
    PermissionKeys.CanViewReportPayrollPayslip,
    payslip,
    ['payrollCycleId', 'employeeId'],
  ),
  payroll(
    'payroll-comparison',
    'Payroll cycle compared with the previous cycle',
    PermissionKeys.CanViewReportPayrollComparison,
    comparison,
  ),
  payroll(
    'payroll-bank-schedule',
    'Net pay schedule for bank payments',
    PermissionKeys.CanViewReportPayrollBankSchedule,
    (s) =>
      paymentSchedule(
        s,
        'bank',
        sql`e.bank_name AS "bankName", e.bank_account_name AS "accountName",
          e.bank_account_number AS "accountNumber"`,
      ),
  ),
  payroll(
    'payroll-momo-schedule',
    'Net pay schedule for mobile money payments',
    PermissionKeys.CanViewReportPayrollMomoSchedule,
    (s) => paymentSchedule(s, 'mobile_money', sql`e.mobile_money_number AS "mobileMoneyNumber"`),
  ),
  payroll(
    'payroll-cash-schedule',
    'Net pay schedule for cash payments',
    PermissionKeys.CanViewReportPayrollCashSchedule,
    (s) => paymentSchedule(s, 'cash', sql`e.telephone AS "telephone"`),
  ),
];
