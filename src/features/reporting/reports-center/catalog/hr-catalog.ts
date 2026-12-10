import { PermissionKeys } from '@/shared/permissions/constants';
import { EmploymentStatus } from '@/db/schemas/enums';
import { EMPLOYMENT_STATUS_LABELS, EMPLOYMENT_TYPE_LABELS } from '../utils/report-labels';
import { defineCatalogReport } from './catalog.types';
import { countWhere, date, groupRows, label, section, text, whole } from './catalog-table';
import type { CatalogColumn } from './catalog-table';

/** Row of the employee catalog reports (server: `areas/hr.ts`, `employeeRows`). */
export interface HrEmployeeRow {
  id: string;
  employeeNumber: string;
  name: string;
  email: string | null;
  telephone: string | null;
  alternatePhone: string | null;
  status: number;
  type: number;
  hireDate: string | null;
  confirmationDate: string | null;
  terminationDate: string | null;
  terminationReason: string | null;
  branchName: string | null;
  locationName: string | null;
  departmentName: string | null;
  jobTitleName: string | null;
  supervisorId: string | null;
  supervisorName: string | null;
  supervisorNumber: string | null;
  hasUserAccount: boolean;
}

type Col = CatalogColumn<HrEmployeeRow>;
const NAME: Col = ['Name', (r) => r.name];
const NUMBER: Col = ['Employee #', (r) => r.employeeNumber];
const DEPARTMENT: Col = ['Department', (r) => text(r.departmentName)];
const JOB: Col = ['Job Title', (r) => text(r.jobTitleName)];
const BRANCH: Col = ['Branch', (r) => text(r.branchName)];
const STATUS: Col = ['Status', (r) => label(EMPLOYMENT_STATUS_LABELS, r.status)];
const TYPE: Col = ['Type', (r) => label(EMPLOYMENT_TYPE_LABELS, r.type)];
const HIRED: Col = ['Hire Date', (r) => date(r.hireDate)];
const EMPLOYEE_GROUP = { header: 'Employee', fields: ['Name', 'Employee #'] };
const ROLE_GROUP = { header: 'Role', fields: ['Job Title', 'Department', 'Branch'] };

const BRANCH_FILTER = { kind: 'branch' } as const;
const LIST_FILTERS = [BRANCH_FILTER, { kind: 'department' }] as const;
const DATED_FILTERS = [BRANCH_FILTER, { kind: 'department' }, { kind: 'dateRange' }] as const;

const isActive = (r: HrEmployeeRow) => r.status === EmploymentStatus.ACTIVE;

/** Count per group (department, job title or status) plus the employees under each. */
function groupedEmployees(
  rows: HrEmployeeRow[],
  by: string,
  groupOf: (r: HrEmployeeRow) => string | null,
  detail: Col[],
) {
  const groups = groupRows(rows, groupOf);
  const ordered = groups.flatMap(([, members]) => members);
  return {
    summary: [
      { label: 'Employees', value: whole(rows.length) },
      { label: `${by}s`, value: whole(groups.length) },
      { label: 'Active', value: whole(countWhere(rows, isActive)) },
    ],
    sections: [
      section(`${by} Summary`, groups, [
        [by, ([name]) => name],
        ['Employees', ([, members]) => whole(members.length)],
        ['Active', ([, members]) => whole(countWhere(members, isActive))],
        ['Share', ([, members]) => `${((members.length / (rows.length || 1)) * 100).toFixed(1)}%`],
      ]),
      section('Employees', ordered, [[by, (r) => text(groupOf(r))], ...detail], [EMPLOYEE_GROUP]),
    ],
  };
}

function datedList(
  rows: HrEmployeeRow[],
  heading: string,
  first: Col[],
  extraSummary: Array<{ label: string; value: string }> = [],
) {
  return {
    summary: [{ label: 'Employees', value: whole(rows.length) }, ...extraSummary],
    sections: [
      section(
        heading,
        rows,
        [...first, NAME, NUMBER, JOB, DEPARTMENT, BRANCH, TYPE],
        [EMPLOYEE_GROUP, ROLE_GROUP],
      ),
    ],
  };
}

export const HR_CATALOG = [
  defineCatalogReport<HrEmployeeRow>({
    key: 'hr-by-department',
    label: 'Employee by Department',
    description: 'Headcount per department with the employees in each.',
    permission: PermissionKeys.CanViewReportHrByDepartment,
    filters: LIST_FILTERS,
    build: (rows) =>
      groupedEmployees(rows, 'Department', (r) => r.departmentName, [
        NAME,
        NUMBER,
        JOB,
        BRANCH,
        STATUS,
      ]),
    emptyMessage: 'No employees matched the selected filters.',
  }),
  defineCatalogReport<HrEmployeeRow>({
    key: 'hr-by-job-title',
    label: 'Employee by Job Title',
    description: 'Headcount per job title with the employees holding each.',
    permission: PermissionKeys.CanViewReportHrByJobTitle,
    filters: LIST_FILTERS,
    build: (rows) =>
      groupedEmployees(rows, 'Job Title', (r) => r.jobTitleName, [
        NAME,
        NUMBER,
        DEPARTMENT,
        BRANCH,
        STATUS,
      ]),
    emptyMessage: 'No employees matched the selected filters.',
  }),
  defineCatalogReport<HrEmployeeRow>({
    key: 'hr-by-status',
    label: 'Employee by Status',
    description: 'Headcount per employment status with the employees in each.',
    permission: PermissionKeys.CanViewReportHrByStatus,
    filters: LIST_FILTERS,
    build: (rows) =>
      groupedEmployees(rows, 'Status', (r) => label(EMPLOYMENT_STATUS_LABELS, r.status), [
        NAME,
        NUMBER,
        JOB,
        DEPARTMENT,
        BRANCH,
        TYPE,
      ]),
    emptyMessage: 'No employees matched the selected filters.',
  }),
  defineCatalogReport<HrEmployeeRow>({
    key: 'hr-contact-list',
    label: 'Employee Contact List',
    description: 'Phone numbers and email addresses of employees.',
    permission: PermissionKeys.CanViewReportHrContactList,
    filters: LIST_FILTERS,
    build: (rows) => ({
      summary: [
        { label: 'Employees', value: whole(rows.length) },
        { label: 'With email', value: whole(countWhere(rows, (r) => Boolean(r.email))) },
      ],
      sections: [
        section(
          'Contacts',
          rows,
          [
            NAME,
            NUMBER,
            ['Phone', (r) => text(r.telephone)],
            ['Alternate Phone', (r) => text(r.alternatePhone)],
            ['Email', (r) => text(r.email)],
            DEPARTMENT,
            BRANCH,
          ],
          [
            EMPLOYEE_GROUP,
            { header: 'Contact', fields: ['Phone', 'Alternate Phone', 'Email'] },
            { header: 'Place', fields: ['Branch', 'Department'] },
          ],
        ),
      ],
    }),
    emptyMessage: 'No employees matched the selected filters.',
  }),
  defineCatalogReport<HrEmployeeRow>({
    key: 'hr-hierarchy',
    label: 'Manager-Subordinate',
    description: 'Each manager or reporting officer with their direct reports.',
    permission: PermissionKeys.CanViewReportHrHierarchy,
    filters: LIST_FILTERS,
    build: (rows) => {
      const managed = rows.filter((r) => r.supervisorId);
      const managers = groupRows(managed, (r) =>
        r.supervisorName ? `${r.supervisorName} (${text(r.supervisorNumber)})` : null,
      );
      return {
        summary: [
          { label: 'Managers', value: whole(managers.length) },
          { label: 'Reporting lines', value: whole(managed.length) },
          { label: 'Without a manager', value: whole(rows.length - managed.length) },
        ],
        sections: [
          section('Managers', managers, [
            ['Manager', ([name]) => name],
            ['Direct Reports', ([, members]) => whole(members.length)],
          ]),
          section(
            'Reporting Lines',
            managers.flatMap(([, members]) => members),
            [
              ['Manager', (r) => text(r.supervisorName)],
              ['Manager #', (r) => text(r.supervisorNumber)],
              NAME,
              NUMBER,
              JOB,
              DEPARTMENT,
              BRANCH,
            ],
            [{ header: 'Manager', fields: ['Manager', 'Manager #'] }, EMPLOYEE_GROUP, ROLE_GROUP],
          ),
        ],
      };
    },
    emptyMessage: 'No employees matched the selected filters.',
  }),
  defineCatalogReport<HrEmployeeRow>({
    key: 'hr-new-hires',
    label: 'New Hires',
    description: 'Employees whose hire date falls in the selected range.',
    permission: PermissionKeys.CanViewReportHrNewHires,
    filters: DATED_FILTERS,
    build: (rows) => datedList(rows, 'New Hires', [HIRED, STATUS]),
    emptyMessage: 'No employees were hired in the selected range.',
  }),
  defineCatalogReport<HrEmployeeRow>({
    key: 'hr-confirmed',
    label: 'Confirmed Employees',
    description: 'Employees whose confirmation date falls in the selected range.',
    permission: PermissionKeys.CanViewReportHrConfirmed,
    filters: DATED_FILTERS,
    build: (rows) =>
      datedList(rows, 'Confirmed Employees', [
        ['Confirmation Date', (r) => date(r.confirmationDate)],
        HIRED,
        STATUS,
      ]),
    emptyMessage: 'No employees were confirmed in the selected range.',
  }),
  defineCatalogReport<HrEmployeeRow>({
    key: 'hr-terminated',
    label: 'Terminated/Resigned',
    description: 'Employees who resigned or were terminated in the selected range.',
    permission: PermissionKeys.CanViewReportHrTerminated,
    filters: DATED_FILTERS,
    build: (rows) =>
      datedList(
        rows,
        'Exits',
        [
          ['Exit Date', (r) => date(r.terminationDate)],
          STATUS,
          ['Reason', (r) => text(r.terminationReason)],
          HIRED,
        ],
        [
          {
            label: 'Resigned',
            value: whole(countWhere(rows, (r) => r.status === EmploymentStatus.RESIGNED)),
          },
          {
            label: 'Terminated',
            value: whole(countWhere(rows, (r) => r.status === EmploymentStatus.TERMINATED)),
          },
        ],
      ),
    emptyMessage: 'No employees left in the selected range.',
  }),
];
