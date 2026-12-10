import { PermissionKeys } from '@/shared/permissions/constants';
import { formatDate, formatDateTime, formatMinutes } from '../utils/report-format';
import { defineCatalogReport } from './catalog.types';
import type { CatalogColumn } from './catalog-table';
import { groupRows, num, section, sum, text, whole } from './catalog-table';

/** One absent or late record (server: `areas/attendance.ts`, `recordsWithStatus`). */
interface RecordRow {
  date: string;
  employeeName: string;
  employeeNumber: string;
  departmentName: string | null;
  branchName: string | null;
  checkInAt: string | null;
  checkOutAt: string | null;
  minutesWorked: number | null;
  source: string | null;
  notes: string | null;
}
/** Days per status for one employee, and month for the monthly report (`employeeTotals`). */
interface TotalsRow {
  month: string | null;
  employeeName: string;
  employeeNumber: string;
  branchName: string | null;
  records: number;
  present: number;
  late: number;
  absent: number;
  halfDay: number;
  leave: number;
  offDay: number;
  minutesWorked: number;
  workedDays: number;
}
export const EMPLOYEE = <
  T extends { employeeName: string; employeeNumber: string },
>(): CatalogColumn<T>[] => [
  ['Employee', (r) => r.employeeName],
  ['Employee #', (r) => r.employeeNumber],
];
export const EMPLOYEE_GROUP = { header: 'Employee', fields: ['Employee', 'Employee #'] };
export const FILTERS = [{ kind: 'employee' }, { kind: 'branch' }, { kind: 'dateRange' }] as const;

function records(rows: RecordRow[], heading: string, withTimes: boolean) {
  return {
    summary: [
      { label: 'Records', value: whole(rows.length) },
      { label: 'Employees', value: whole(groupRows(rows, (r) => r.employeeNumber).length) },
    ],
    sections: [
      section(
        'By Employee',
        groupRows(rows, (r) => `${r.employeeName} (${r.employeeNumber})`),
        [
          ['Employee', ([name]) => name],
          ['Days', ([, m]) => whole(m.length)],
        ],
      ),
      section(
        heading,
        rows,
        [
          ['Date', (r) => formatDate(r.date)],
          ...EMPLOYEE<RecordRow>(),
          ['Department', (r) => text(r.departmentName)],
          ['Branch', (r) => text(r.branchName)],
          ...(withTimes
            ? ([
                ['Check In', (r) => formatDateTime(r.checkInAt)],
                ['Check Out', (r) => formatDateTime(r.checkOutAt)],
                ['Worked', (r) => formatMinutes(r.minutesWorked)],
              ] as CatalogColumn<RecordRow>[])
            : []),
          ['Notes', (r) => text(r.notes)],
        ],
        [EMPLOYEE_GROUP, { header: 'Place', fields: ['Branch', 'Department'] }],
      ),
    ],
  };
}

const DAY_COLUMNS: CatalogColumn<TotalsRow>[] = [
  ['Present', (r) => whole(r.present)],
  ['Late', (r) => whole(r.late)],
  ['Half Day', (r) => whole(r.halfDay)],
  ['Absent', (r) => whole(r.absent)],
  ['Leave', (r) => whole(r.leave)],
  ['Off', (r) => whole(r.offDay)],
];
const totalsSummary = (rows: TotalsRow[]) => [
  { label: 'Employees', value: whole(groupRows(rows, (r) => r.employeeNumber).length) },
  { label: 'Records', value: whole(sum(rows, (r) => r.records)) },
  { label: 'Absent days', value: whole(sum(rows, (r) => r.absent)) },
  { label: 'Worked time', value: formatMinutes(sum(rows, (r) => r.minutesWorked)) },
];

export const ATTENDANCE_CATALOG = [
  defineCatalogReport<RecordRow>({
    key: 'attendance-absence',
    label: 'Absence',
    description: 'Days recorded as absent in the range.',
    permission: PermissionKeys.CanViewReportAttendanceAbsence,
    filters: FILTERS,
    build: (rows) => records(rows, 'Absences', false),
    emptyMessage: 'No absences were recorded in the selected range.',
  }),
  defineCatalogReport<RecordRow>({
    key: 'attendance-late',
    label: 'Late Arrivals',
    description: 'Days recorded as late in the range, with check-in times.',
    permission: PermissionKeys.CanViewReportAttendanceLate,
    filters: FILTERS,
    build: (rows) => records(rows, 'Late Arrivals', true),
    emptyMessage: 'No late arrivals were recorded in the selected range.',
  }),
  defineCatalogReport<TotalsRow>({
    key: 'attendance-monthly',
    label: 'Monthly Attendance',
    description: 'Days per attendance status and worked time, per employee and month.',
    permission: PermissionKeys.CanViewReportAttendanceMonthly,
    filters: FILTERS,
    build: (rows) => ({
      summary: totalsSummary(rows),
      sections: [
        section(
          'Monthly Attendance',
          rows,
          [
            ['Month', (r) => text(r.month)],
            ...EMPLOYEE<TotalsRow>(),
            ['Branch', (r) => text(r.branchName)],
            ...DAY_COLUMNS,
            ['Worked', (r) => formatMinutes(r.minutesWorked)],
          ],
          [EMPLOYEE_GROUP, { header: 'Absent / Leave', fields: ['Absent', 'Leave', 'Off'] }],
        ),
      ],
    }),
    emptyMessage: 'No attendance was recorded in the selected range.',
  }),
  defineCatalogReport<TotalsRow>({
    key: 'attendance-worked-hours',
    label: 'Worked Hours',
    description: 'Worked time per employee in the range, with the average per worked day.',
    permission: PermissionKeys.CanViewReportAttendanceWorkedHours,
    filters: FILTERS,
    build: (rows) => ({
      summary: totalsSummary(rows),
      sections: [
        section(
          'Worked Hours',
          rows,
          [
            ...EMPLOYEE<TotalsRow>(),
            ['Branch', (r) => text(r.branchName)],
            ['Worked Days', (r) => whole(r.workedDays)],
            ['Worked', (r) => formatMinutes(r.minutesWorked)],
            [
              'Average per Day',
              (r) =>
                formatMinutes(r.workedDays ? Math.round(num(r.minutesWorked) / r.workedDays) : 0),
            ],
            ['Records', (r) => whole(r.records)],
          ],
          [EMPLOYEE_GROUP],
        ),
      ],
    }),
    emptyMessage: 'No attendance was recorded in the selected range.',
  }),
];
