import { describe, expect, it, mock } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const page = <T,>(rows: T[]) => ({
  data: { data: rows, meta: { page: 1, pageSize: 20, totalRecords: rows.length, totalPages: 1 } },
  isLoading: false,
  isFetching: false,
  error: undefined,
  refetch: () => {},
});
const failed = {
  data: undefined,
  isLoading: false,
  isFetching: false,
  error: { status: 500 },
  refetch: () => {},
};
const empty = {
  data: [],
  isLoading: false,
  isFetching: false,
  error: undefined,
  refetch: () => {},
};
const mutation = () => [() => ({ unwrap: async () => ({}) }), { isLoading: false }];

/** Every RTK hook the module exports, as a harmless default; tests override what they render. */
function mockApi(file: string, overrides: Record<string, unknown>) {
  const source = readFileSync(join(import.meta.dir, file), 'utf8');
  const names = [...new Set(source.match(/\buse[A-Z]\w+(Query|Mutation)\b/g) ?? [])];
  const hooks: Record<string, unknown> = {};
  for (const name of names) hooks[name] = name.endsWith('Mutation') ? mutation : () => empty;
  return { ...hooks, ...overrides };
}

const hrOverrides: Record<string, unknown> = {
  useListDepartmentsQuery: () =>
    page([
      { id: 'd1', companyId: 'c', code: 'OPS', name: 'Operations', isActive: true },
      { id: 'd2', companyId: 'c', code: null, name: 'Finance', isActive: false },
    ]),
  useListJobTitlesQuery: () => failed,
  useListLeaveTypesQuery: () =>
    page([
      {
        id: 'l1',
        companyId: 'c',
        code: 'AL',
        name: 'Annual leave',
        isPaid: true,
        minAdvanceDays: 7,
        allowEmergencySameDay: false,
        isActive: true,
      },
    ]),
};
mock.module('../api/hr.api', () => mockApi('../api/hr.api.ts', hrOverrides));
mock.module('../../payroll/api/payroll.api', () =>
  mockApi('../../payroll/api/payroll.api.ts', {
    useListPayrollGroupsQuery: () =>
      page([
        {
          id: 'g1',
          companyId: 'c',
          name: 'Head office',
          payFrequency: 0,
          currencyCode: 'GHS',
          isActive: true,
        },
      ]),
    useListPayrollCyclesQuery: () =>
      page([
        {
          id: 'pc1',
          companyId: 'c',
          payrollGroupId: 'g1',
          payrollGroupName: 'Head office',
          name: 'November 2026',
          periodStart: '2026-11-01',
          periodEnd: '2026-11-30',
          status: 3,
          latestRunId: 'run1',
          latestRunStatus: 3,
          journalBatchId: null,
        },
      ]),
    useListCompensationQuery: () =>
      page([
        {
          id: 'ec1',
          employeeName: 'Ama Mensah',
          payrollGroupName: 'Head office',
          basePayPsw: 350000,
          currencyCode: 'GHS',
          effectiveFrom: '2026-01-01T00:00:00Z',
        },
      ]),
    useGetPayslipDetailQuery: () => ({
      data: {
        id: 'ps1',
        payslipNumber: 'PS-0042',
        issuedAt: '2026-11-30T00:00:00Z',
        employeeName: 'Ama Mensah',
        employeeNumber: 'E-7',
        departmentName: 'Operations',
        jobTitleName: 'Clerk',
        basePayPsw: 350000,
        grossPayPsw: 380000,
        totalDeductionsPsw: 50000,
        netPayPsw: 330000,
        currencyCode: 'GHS',
        payrollCycleName: 'November 2026',
        periodStart: '2026-11-01',
        periodEnd: '2026-11-30',
        paymentDate: '2026-11-28',
        items: [
          {
            id: 'i1',
            itemType: 0,
            code: 'BASIC',
            name: 'Basic pay',
            amountPsw: 350000,
            isTaxable: true,
          },
          {
            id: 'i2',
            itemType: 1,
            code: 'SSNIT',
            name: 'SSNIT',
            amountPsw: 19250,
            isTaxable: false,
          },
        ],
      },
      isLoading: false,
      isFetching: false,
      error: undefined,
      refetch: () => {},
    }),
  }),
);
mock.module('@/features/audit/components/entity-audit-history-card', () => ({
  EntityAuditHistoryCard: () => null,
}));

const { DepartmentsPage } = await import('../components/departments/departments-page');
const { JobTitlesPage } = await import('../components/job-titles/job-titles-page');
const { LeaveTypesPage } = await import('../components/leave-types/leave-types-page');
const { PayrollGroupsPage } = await import(
  '../../payroll/components/payroll-groups/payroll-groups-page'
);
const { PayrollCyclesPage } = await import(
  '../../payroll/components/payroll-cycles/payroll-cycles-page'
);
const { CompensationAssignmentsTable } = await import(
  '../../payroll/components/payroll-compensation/compensation-assignments-table'
);
const { PayslipDetailPage } = await import(
  '../../payroll/components/payslip-detail/payslip-detail-page'
);

const render = (node: ReactNode, path = '/') =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/payroll/payslips/:id" element={node} />
        <Route path="*" element={node} />
      </Routes>
    </MemoryRouter>,
  );

describe('HR lists on the ERP template', () => {
  it('departments: title, search, status badges and add action', () => {
    const html = render(<DepartmentsPage />);
    expect(html).toContain('<h1');
    expect(html).toContain('Departments');
    expect(html).toContain('Search departments');
    expect(html).toContain('Operations');
    expect(html).toContain('Inactive');
    expect(html).toContain('Add department');
  });

  it('job titles: a failed load shows an in-page error with Retry', () => {
    const html = render(<JobTitlesPage />);
    expect(html).toContain('Job titles could not be loaded.');
    expect(html).toContain('Retry');
  });

  it('leave types: same columns and values as before', () => {
    const html = render(<LeaveTypesPage />);
    for (const text of ['Annual leave', 'Yes', '7', 'Blocked', 'Min advance (days)'])
      expect(html).toContain(text);
  });
});

describe('payroll pages on the ERP template', () => {
  it('groups: monthly frequency label and currency', () => {
    const html = render(<PayrollGroupsPage />);
    expect(html).toContain('Head office');
    expect(html).toContain('Monthly');
    expect(html).toContain('Search payroll groups');
  });

  it('cycles: status badges and actions enabled by status', () => {
    const html = render(<PayrollCyclesPage />);
    expect(html).toContain('November 2026');
    expect(html).toContain('Approved');
    // An approved cycle's next step is a button; other allowed actions sit in the ⋮ menu.
    expect(html).toMatch(/<button[^>]*>Journalize<\/button>/);
    expect(html).not.toMatch(/>Run<\/button>/);
    expect(html).toContain('aria-label="Payroll cycle actions"');
  });

  it('compensation: base pay shown as money, not raw pesewas', () => {
    const html = renderToStaticMarkup(<CompensationAssignmentsTable onAssign={() => {}} />);
    expect(html).toContain('Ama Mensah');
    expect(html).toContain('3,500.00');
    expect(html).not.toContain('350000');
    expect(html).toContain('Assign compensation');
  });

  it('payslip: header with status, pay summary and both item tables', () => {
    const html = render(<PayslipDetailPage />, '/payroll/payslips/ps1');
    expect(html).toContain('Payslip PS-0042');
    expect(html).toContain('Issued');
    expect(html).toContain('Net pay');
    expect(html).toContain('3,300.00');
    expect(html).toContain('Basic pay');
    expect(html).toContain('SSNIT');
    expect(html).toContain('Print payslip');
  });
});
