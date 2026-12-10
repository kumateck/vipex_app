import { PermissionKeys } from '@/shared/permissions/constants';
import { formatDateTime } from '../utils/report-format';
import {
  EXPENSE_FUNDING_SOURCE_LABELS,
  EXPENSE_REQUEST_STATUS_LABELS,
} from '../utils/report-labels';
import { defineCatalogReport } from './catalog.types';
import type { CatalogColumn } from './catalog-table';
import { groupRows, label, money, num, section, sum, text, whole } from './catalog-table';

/** An expense request (server: `areas/finance.ts`, `expenseRequests`). */
interface ExpenseRow {
  createdAt: string | null;
  referenceNo: string | null;
  status: number;
  fundingSource: number;
  amountPsw: number;
  purpose: string | null;
  branchName: string | null;
  categoryCode: string | null;
  categoryName: string | null;
  requestedBy: string | null;
  approvedBy: string | null;
  paidBy: string | null;
  paidAt: string | null;
  postedAt: string | null;
  rejectionReason: string | null;
}
/** Ledger total of one branch and account (`ledgerByBranch`). */
interface LedgerRow {
  branchName: string;
  accountCode: string;
  accountName: string;
  lines: number;
  amountPsw: number;
}
interface PayrollCostRow {
  branchName: string;
  employees: number;
  grossPsw: number;
  netPsw: number;
  deductionsPsw: number;
  employerPsw: number;
}

type Col = CatalogColumn<ExpenseRow>;
const at = (value: string | null | undefined) => formatDateTime(value ?? null);
const FILTERS = [{ kind: 'branch' }, { kind: 'dateRange' }] as const;
const REQUEST: Col[] = [
  ['Created', (r) => at(r.createdAt)],
  ['Reference', (r) => text(r.referenceNo)],
  ['Branch', (r) => text(r.branchName)],
  ['Category', (r) => text(r.categoryName)],
  ['Purpose', (r) => text(r.purpose)],
  ['Funding', (r) => label(EXPENSE_FUNDING_SOURCE_LABELS, r.fundingSource)],
  ['Amount', (r) => money(r.amountPsw)],
  ['Status', (r) => label(EXPENSE_REQUEST_STATUS_LABELS, r.status)],
  ['Requested By', (r) => text(r.requestedBy)],
];
const REQUEST_GROUPS = [
  { header: 'Request', fields: ['Reference', 'Created', 'Requested By'] },
  { header: 'Expense', fields: ['Category', 'Purpose', 'Funding'] },
];

function expenses(rows: ExpenseRow[], heading: string, extra: Col[] = []) {
  return {
    summary: [
      { label: 'Requests', value: whole(rows.length) },
      { label: 'Amount', value: money(sum(rows, (r) => r.amountPsw)) },
      { label: 'Categories', value: whole(groupRows(rows, (r) => r.categoryName).length) },
    ],
    sections: [
      section(
        'By Category',
        groupRows(rows, (r) => r.categoryName),
        [
          ['Category', ([name]) => name],
          ['Requests', ([, m]) => whole(m.length)],
          ['Amount', ([, m]) => money(sum(m, (r) => r.amountPsw))],
        ],
      ),
      section(heading, rows, [...REQUEST, ...extra], REQUEST_GROUPS),
    ],
  };
}

/** Ledger totals per branch, then per branch and account. */
function ledger(rows: LedgerRow[], name: string) {
  const branches = groupRows(rows, (r) => r.branchName);
  return {
    summary: [
      { label: name, value: money(sum(rows, (r) => r.amountPsw)) },
      { label: 'Branches', value: whole(branches.length) },
      { label: 'Accounts', value: whole(groupRows(rows, (r) => r.accountCode).length) },
    ],
    sections: [
      section('By Branch', branches, [
        ['Branch', ([branch]) => branch],
        [name, ([, m]) => money(sum(m, (r) => r.amountPsw))],
      ]),
      section(
        'By Branch and Account',
        rows,
        [
          ['Branch', (r) => r.branchName],
          ['Account Code', (r) => r.accountCode],
          ['Account', (r) => r.accountName],
          ['Journal Lines', (r) => whole(r.lines)],
          [name, (r) => money(r.amountPsw)],
        ],
        [{ header: 'Account', fields: ['Account', 'Account Code'] }],
      ),
    ],
  };
}

export const FINANCE_CATALOG = [
  defineCatalogReport<ExpenseRow>({
    key: 'expenses-requests',
    label: 'Expense Requests',
    description: 'Every expense request created in the range, whatever its status.',
    permission: PermissionKeys.CanViewReportExpensesRequests,
    filters: FILTERS,
    build: (rows) => {
      const view = expenses(rows, 'Requests', [
        ['Rejection Reason', (r) => text(r.rejectionReason)],
      ]);
      return {
        ...view,
        sections: [
          section(
            'By Status',
            groupRows(rows, (r) => label(EXPENSE_REQUEST_STATUS_LABELS, r.status)),
            [
              ['Status', ([name]) => name],
              ['Requests', ([, m]) => whole(m.length)],
              ['Amount', ([, m]) => money(sum(m, (r) => r.amountPsw))],
            ],
          ),
          ...view.sections,
        ],
      };
    },
    emptyMessage: 'No expense requests were created in the selected range.',
  }),
  defineCatalogReport<ExpenseRow>({
    key: 'expenses-approved',
    label: 'Approved Expenses',
    description:
      'Expense requests created in the range that were approved (including those since paid or posted).',
    permission: PermissionKeys.CanViewReportExpensesApproved,
    filters: FILTERS,
    build: (rows) =>
      expenses(rows, 'Approved Requests', [['Approved By', (r) => text(r.approvedBy)]]),
    emptyMessage: 'No approved expenses in the selected range.',
  }),
  defineCatalogReport<ExpenseRow>({
    key: 'expenses-paid',
    label: 'Paid Expenses',
    description: 'Expenses paid in the range, by payment date.',
    permission: PermissionKeys.CanViewReportExpensesPaid,
    filters: FILTERS,
    build: (rows) =>
      expenses(rows, 'Paid Expenses', [
        ['Paid', (r) => at(r.paidAt)],
        ['Paid By', (r) => text(r.paidBy)],
        ['Posted', (r) => at(r.postedAt)],
      ]),
    emptyMessage: 'No expenses were paid in the selected range.',
  }),
  defineCatalogReport<ExpenseRow>({
    key: 'expenses-unpaid',
    label: 'Unpaid Expenses',
    description: 'Approved expense requests created in the range that are not yet paid.',
    permission: PermissionKeys.CanViewReportExpensesUnpaid,
    filters: FILTERS,
    build: (rows) =>
      expenses(rows, 'Awaiting Payment', [['Approved By', (r) => text(r.approvedBy)]]),
    emptyMessage: 'No approved expenses are waiting for payment.',
  }),
  defineCatalogReport<LedgerRow>({
    key: 'branch-revenue',
    label: 'Branch Revenue',
    description:
      'Income per branch and income account, from the ledger (as in Branch Profit Summary).',
    permission: PermissionKeys.CanViewReportBranchRevenue,
    filters: FILTERS,
    build: (rows) => ledger(rows, 'Income'),
    emptyMessage: 'No income was posted in the selected range.',
  }),
  defineCatalogReport<LedgerRow>({
    key: 'branch-expense',
    label: 'Branch Expense',
    description:
      'Expenses per branch and expense account, from the ledger (as in Branch Profit Summary).',
    permission: PermissionKeys.CanViewReportBranchExpense,
    filters: FILTERS,
    build: (rows) => ledger(rows, 'Expense'),
    emptyMessage: 'No expenses were posted in the selected range.',
  }),
  defineCatalogReport<PayrollCostRow>({
    key: 'branch-payroll-cost',
    label: 'Payroll Cost by Branch',
    description: 'Gross pay plus employer contributions per branch for a payroll cycle.',
    permission: PermissionKeys.CanViewReportBranchPayrollCost,
    filters: [{ kind: 'payrollCycle' }, { kind: 'branch' }],
    required: ['payrollCycleId'],
    build: (rows) => {
      const cost = (r: PayrollCostRow) => num(r.grossPsw) + num(r.employerPsw);
      return {
        summary: [
          { label: 'Employees', value: whole(sum(rows, (r) => r.employees)) },
          { label: 'Gross pay', value: money(sum(rows, (r) => r.grossPsw)) },
          { label: 'Employer contributions', value: money(sum(rows, (r) => r.employerPsw)) },
          { label: 'Payroll cost', value: money(sum(rows, cost)) },
        ],
        sections: [
          section('Payroll Cost', rows, [
            ['Branch', (r) => r.branchName],
            ['Employees', (r) => whole(r.employees)],
            ['Gross Pay', (r) => money(r.grossPsw)],
            ['Employer Contributions', (r) => money(r.employerPsw)],
            ['Payroll Cost', (r) => money(cost(r))],
            ['Deductions', (r) => money(r.deductionsPsw)],
            ['Net Pay', (r) => money(r.netPsw)],
          ]),
        ],
      };
    },
    emptyMessage: 'No payroll run was found for the selected cycle and branch.',
  }),
];
