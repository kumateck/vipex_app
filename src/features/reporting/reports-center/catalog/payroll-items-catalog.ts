import { PermissionKeys } from '@/shared/permissions/constants';
import { PayrollItemType } from '@/db/schemas/enums';
import { defineCatalogReport } from './catalog.types';
import { date, groupRows, money, num, section, sum, text, whole } from './catalog-table';
import { CYCLE_FILTERS } from './payroll-catalog';

/** Totals of one item code (server: `areas/payroll.ts`, `cycleSummary`). */
interface CycleItemRow {
  cycleName: string;
  periodStart: string | null;
  periodEnd: string | null;
  paymentDate: string | null;
  itemType: number;
  code: string;
  name: string;
  employees: number;
  amountPsw: number;
}

/** One item of one employee (server: `runItems` and `payslip`). */
interface EmployeeItemRow {
  employeeNumber: string;
  employeeName: string;
  branchName: string | null;
  departmentName?: string | null;
  jobTitleName?: string | null;
  basePsw: number;
  grossPsw: number;
  netPsw: number;
  deductionsPsw?: number;
  payslipNumber?: string | null;
  issuedAt?: string | null;
  cycleName?: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  itemType: number | null;
  code: string | null;
  name: string | null;
  amountPsw: number | null;
}

const ITEM_TYPE_HEADINGS: Array<[number, string]> = [
  [PayrollItemType.EARNING, 'Earnings'],
  [PayrollItemType.DEDUCTION, 'Deductions'],
  [PayrollItemType.EMPLOYER_CONTRIBUTION, 'Employer Contributions'],
];

const NO_RUN = 'No payroll run was found for the selected cycle and branch.';
const ofType = <TRow extends { itemType: number | null }>(rows: TRow[], type: number) =>
  rows.filter((r) => r.itemType === type);

export const PAYROLL_ITEMS_CATALOG = [
  defineCatalogReport<CycleItemRow>({
    key: 'payroll-cycle-summary',
    label: 'Payroll Cycle Summary',
    description: 'Totals of every earning, deduction and employer contribution in a cycle.',
    permission: PermissionKeys.CanViewReportPayrollCycleSummary,
    filters: CYCLE_FILTERS,
    required: ['payrollCycleId'],
    build: (rows) => {
      const first = rows[0];
      return {
        summary: [
          { label: 'Cycle', value: text(first?.cycleName) },
          {
            label: 'Period',
            value: first ? `${date(first.periodStart)} - ${date(first.periodEnd)}` : '-',
          },
          { label: 'Payment date', value: date(first?.paymentDate) },
          ...ITEM_TYPE_HEADINGS.map(([type, heading]) => ({
            label: heading,
            value: money(sum(ofType(rows, type), (r) => r.amountPsw)),
          })),
        ],
        sections: ITEM_TYPE_HEADINGS.map(([type, heading]) =>
          section(heading, ofType(rows, type), [
            ['Code', (r) => r.code],
            ['Item', (r) => r.name],
            ['Employees', (r) => whole(r.employees)],
            ['Amount', (r) => money(r.amountPsw)],
          ]),
        ),
      };
    },
    emptyMessage: NO_RUN,
  }),
  defineCatalogReport<EmployeeItemRow>({
    key: 'payroll-gross-to-net',
    label: 'Gross to Net',
    description: 'Each employee from gross pay through every deduction to net pay.',
    permission: PermissionKeys.CanViewReportPayrollGrossToNet,
    filters: CYCLE_FILTERS,
    required: ['payrollCycleId'],
    build: (rows) => {
      const deductionCodes = groupRows(ofType(rows, PayrollItemType.DEDUCTION), (r) => r.name);
      const employees = groupRows(rows, (r) => `${r.employeeName} (${r.employeeNumber})`);
      const amount = (items: EmployeeItemRow[], type: number, name?: string) =>
        sum(
          items.filter((r) => r.itemType === type && (name === undefined || r.name === name)),
          (r) => r.amountPsw,
        );
      return {
        summary: [
          { label: 'Employees', value: whole(employees.length) },
          { label: 'Gross pay', value: money(sum(employees, ([, items]) => items[0]?.grossPsw)) },
          {
            label: 'Deductions',
            value: money(amount(rows, PayrollItemType.DEDUCTION)),
          },
          { label: 'Net pay', value: money(sum(employees, ([, items]) => items[0]?.netPsw)) },
        ],
        sections: [
          section('Gross to Net', employees, [
            ['Employee', ([name]) => name],
            ['Branch', ([, items]) => text(items[0]?.branchName)],
            ['Base Pay', ([, items]) => money(items[0]?.basePsw)],
            ['Earnings', ([, items]) => money(amount(items, PayrollItemType.EARNING))],
            ['Gross Pay', ([, items]) => money(items[0]?.grossPsw)],
            ...deductionCodes.map(
              ([name]) =>
                [
                  name,
                  ([, items]: [string, EmployeeItemRow[]]) =>
                    money(amount(items, PayrollItemType.DEDUCTION, name)),
                ] as const,
            ),
            ['Total Deductions', ([, items]) => money(amount(items, PayrollItemType.DEDUCTION))],
            ['Net Pay', ([, items]) => money(items[0]?.netPsw)],
          ]),
        ],
      };
    },
    emptyMessage: NO_RUN,
  }),
  defineCatalogReport<EmployeeItemRow>({
    key: 'payroll-payslip',
    label: 'Payslip',
    description: 'One employee’s earnings, deductions and net pay for a payroll cycle.',
    permission: PermissionKeys.CanViewReportPayrollPayslip,
    filters: [{ kind: 'payrollCycle' }, { kind: 'employee' }],
    required: ['payrollCycleId', 'employeeId'],
    build: (rows) => {
      const e = rows[0];
      if (!e) return { summary: [], sections: [] };
      const lines = (type: number) =>
        section(type === PayrollItemType.EARNING ? 'Earnings' : 'Deductions', ofType(rows, type), [
          ['Item', (r) => text(r.name)],
          ['Amount', (r) => money(r.amountPsw)],
        ]);
      return {
        summary: [
          { label: 'Employee', value: `${e.employeeName} (${e.employeeNumber})` },
          { label: 'Payslip #', value: text(e.payslipNumber) },
          { label: 'Gross pay', value: money(e.grossPsw) },
          { label: 'Net pay', value: money(e.netPsw) },
        ],
        sections: [
          section(
            'Pay Details',
            [e],
            [
              ['Cycle', (r) => text(r.cycleName)],
              ['Period', (r) => `${date(r.periodStart)} - ${date(r.periodEnd)}`],
              ['Branch', (r) => text(r.branchName)],
              ['Department', (r) => text(r.departmentName)],
              ['Job Title', (r) => text(r.jobTitleName)],
              ['Base Pay', (r) => money(r.basePsw)],
              ['Total Deductions', (r) => money(num(r.deductionsPsw))],
              ['Issued', (r) => date(r.issuedAt)],
            ],
          ),
          lines(PayrollItemType.EARNING),
          lines(PayrollItemType.DEDUCTION),
        ],
      };
    },
    emptyMessage: 'The employee is not in this payroll cycle’s run.',
  }),
];
