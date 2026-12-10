import { PermissionKeys } from '@/shared/permissions/constants';
import { defineCatalogReport } from './catalog.types';
import type { CatalogColumn } from './catalog-table';
import { countWhere, groupRows, money, num, section, sum, text, whole } from './catalog-table';

/** One employee in the cycle's latest run (server: `areas/payroll.ts`, `runEmployees`). */
export interface PayrollEmployeeRow {
  employeeNumber: string;
  employeeName: string;
  branchName: string | null;
  departmentName: string | null;
  jobTitleName: string | null;
  basePsw: number;
  grossPsw: number;
  deductionsPsw: number;
  netPsw: number;
  bankName?: string | null;
  accountName?: string | null;
  accountNumber?: string | null;
  mobileMoneyNumber?: string | null;
  telephone?: string | null;
}

interface ComparisonRow {
  employeeNumber: string;
  employeeName: string;
  branchName: string | null;
  previousCycleName: string | null;
  previousGrossPsw: number | null;
  currentGrossPsw: number | null;
  previousNetPsw: number | null;
  currentNetPsw: number | null;
}

type Col = CatalogColumn<PayrollEmployeeRow>;
const EMPLOYEE: Col[] = [
  ['Employee', (r) => r.employeeName],
  ['Employee #', (r) => r.employeeNumber],
];
const EMPLOYEE_GROUP = { header: 'Employee', fields: ['Employee', 'Employee #'] };
const NET: Col = ['Net Pay', (r) => money(r.netPsw)];
export const CYCLE_FILTERS = [{ kind: 'payrollCycle' }, { kind: 'branch' }] as const;
const CYCLE_ONLY = ['payrollCycleId'] as const;
const NO_RUN = 'No payroll run was found for the selected cycle and branch.';

const payTotals = (rows: PayrollEmployeeRow[]) => [
  { label: 'Employees', value: whole(rows.length) },
  { label: 'Gross pay', value: money(sum(rows, (r) => r.grossPsw)) },
  { label: 'Deductions', value: money(sum(rows, (r) => r.deductionsPsw)) },
  { label: 'Net pay', value: money(sum(rows, (r) => r.netPsw)) },
];

/** Register totals per branch or department, then the employees under each. */
function registerBy(
  rows: PayrollEmployeeRow[],
  by: string,
  of: (r: PayrollEmployeeRow) => string | null,
) {
  const groups = groupRows(rows, of);
  const total = (members: PayrollEmployeeRow[], pick: (r: PayrollEmployeeRow) => number) =>
    money(sum(members, pick));
  return {
    summary: payTotals(rows),
    sections: [
      section(`${by} Totals`, groups, [
        [by, ([name]) => name],
        ['Employees', ([, m]) => whole(m.length)],
        ['Base Pay', ([, m]) => total(m, (r) => r.basePsw)],
        ['Gross Pay', ([, m]) => total(m, (r) => r.grossPsw)],
        ['Deductions', ([, m]) => total(m, (r) => r.deductionsPsw)],
        ['Net Pay', ([, m]) => total(m, (r) => r.netPsw)],
      ]),
      section(
        'Employees',
        groups.flatMap(([, m]) => m),
        [
          [by, (r) => text(of(r))],
          ...EMPLOYEE,
          ['Job Title', (r) => text(r.jobTitleName)],
          ['Gross Pay', (r) => money(r.grossPsw)],
          ['Deductions', (r) => money(r.deductionsPsw)],
          NET,
        ],
        [EMPLOYEE_GROUP],
      ),
    ],
  };
}

/** Who to pay by one method and how much, with the details the payment needs. */
function schedule(
  rows: PayrollEmployeeRow[],
  account: Col[],
  hasAccount: (r: PayrollEmployeeRow) => boolean,
) {
  return {
    summary: [
      { label: 'Employees', value: whole(rows.length) },
      { label: 'Total to pay', value: money(sum(rows, (r) => r.netPsw)) },
      { label: 'Missing details', value: whole(countWhere(rows, (r) => !hasAccount(r))) },
    ],
    sections: [
      section(
        'Payment Schedule',
        rows,
        [...EMPLOYEE, ['Branch', (r) => text(r.branchName)], ...account, NET],
        [EMPLOYEE_GROUP],
      ),
    ],
  };
}

const change = (current: number | null, previous: number | null) => {
  const diff = num(current) - num(previous);
  return diff === 0 ? '-' : `${diff > 0 ? '+' : ''}${money(diff)}`;
};

export const PAYROLL_CATALOG = [
  defineCatalogReport<PayrollEmployeeRow>({
    key: 'payroll-register-branch',
    label: 'Payroll Register (Branch)',
    description: 'Payroll totals per branch for a payroll cycle.',
    permission: PermissionKeys.CanViewReportPayrollRegisterBranch,
    filters: CYCLE_FILTERS,
    required: CYCLE_ONLY,
    build: (rows) => registerBy(rows, 'Branch', (r) => r.branchName),
    emptyMessage: NO_RUN,
  }),
  defineCatalogReport<PayrollEmployeeRow>({
    key: 'payroll-register-department',
    label: 'Payroll Register (Department)',
    description: 'Payroll totals per department for a payroll cycle.',
    permission: PermissionKeys.CanViewReportPayrollRegisterDepartment,
    filters: CYCLE_FILTERS,
    required: CYCLE_ONLY,
    build: (rows) => registerBy(rows, 'Department', (r) => r.departmentName),
    emptyMessage: NO_RUN,
  }),
  defineCatalogReport<PayrollEmployeeRow>({
    key: 'payroll-bank-schedule',
    label: 'Bank Payment Schedule',
    description: 'Net pay of employees paid by bank, with their account details.',
    permission: PermissionKeys.CanViewReportPayrollBankSchedule,
    filters: CYCLE_FILTERS,
    required: CYCLE_ONLY,
    build: (rows) =>
      schedule(
        rows,
        [
          ['Bank', (r) => text(r.bankName)],
          ['Account Name', (r) => text(r.accountName)],
          ['Account Number', (r) => text(r.accountNumber)],
        ],
        (r) => Boolean(r.accountNumber),
      ),
    emptyMessage: 'No employees in this cycle are paid by bank.',
  }),
  defineCatalogReport<PayrollEmployeeRow>({
    key: 'payroll-momo-schedule',
    label: 'Mobile Money Schedule',
    description: 'Net pay of employees paid by mobile money, with their wallet numbers.',
    permission: PermissionKeys.CanViewReportPayrollMomoSchedule,
    filters: CYCLE_FILTERS,
    required: CYCLE_ONLY,
    build: (rows) =>
      schedule(rows, [['Mobile Money Number', (r) => text(r.mobileMoneyNumber)]], (r) =>
        Boolean(r.mobileMoneyNumber),
      ),
    emptyMessage: 'No employees in this cycle are paid by mobile money.',
  }),
  defineCatalogReport<PayrollEmployeeRow>({
    key: 'payroll-cash-schedule',
    label: 'Cash Payment Schedule',
    description: 'Net pay of employees paid in cash (or with no payment method set).',
    permission: PermissionKeys.CanViewReportPayrollCashSchedule,
    filters: CYCLE_FILTERS,
    required: CYCLE_ONLY,
    build: (rows) => schedule(rows, [['Phone', (r) => text(r.telephone)]], () => true),
    emptyMessage: 'No employees in this cycle are paid in cash.',
  }),
  defineCatalogReport<ComparisonRow>({
    key: 'payroll-comparison',
    label: 'Payroll Comparison',
    description: 'Gross and net pay per employee against the previous cycle of the same group.',
    permission: PermissionKeys.CanViewReportPayrollComparison,
    filters: CYCLE_FILTERS,
    required: CYCLE_ONLY,
    build: (rows) => {
      const currentNet = sum(rows, (r) => r.currentNetPsw);
      const previousNet = sum(rows, (r) => r.previousNetPsw);
      return {
        summary: [
          {
            label: 'Previous cycle',
            value: text(rows.find((r) => r.previousCycleName)?.previousCycleName),
          },
          { label: 'Net pay (this cycle)', value: money(currentNet) },
          { label: 'Net pay (previous)', value: money(previousNet) },
          { label: 'Change', value: change(currentNet, previousNet) },
          { label: 'Joined', value: whole(countWhere(rows, (r) => r.previousNetPsw === null)) },
          { label: 'Left', value: whole(countWhere(rows, (r) => r.currentNetPsw === null)) },
        ],
        sections: [
          section(
            'Employees',
            rows,
            [
              ['Employee', (r) => r.employeeName],
              ['Employee #', (r) => r.employeeNumber],
              ['Branch', (r) => text(r.branchName)],
              [
                'Previous Gross',
                (r) => (r.previousGrossPsw === null ? '-' : money(r.previousGrossPsw)),
              ],
              [
                'Current Gross',
                (r) => (r.currentGrossPsw === null ? '-' : money(r.currentGrossPsw)),
              ],
              ['Previous Net', (r) => (r.previousNetPsw === null ? '-' : money(r.previousNetPsw))],
              ['Current Net', (r) => (r.currentNetPsw === null ? '-' : money(r.currentNetPsw))],
              ['Net Change', (r) => change(r.currentNetPsw, r.previousNetPsw)],
            ],
            [
              EMPLOYEE_GROUP,
              { header: 'Gross', fields: ['Current Gross', 'Previous Gross'] },
              { header: 'Net', fields: ['Current Net', 'Previous Net', 'Net Change'] },
            ],
          ),
        ],
      };
    },
    emptyMessage: NO_RUN,
  }),
];
