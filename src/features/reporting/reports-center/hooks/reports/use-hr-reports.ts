import { useMemo } from 'react';
import {
  useGetAttendanceReportQuery,
  useGetEmployeeMasterReportQuery,
  useGetLeaveRequestsReportQuery,
} from '../../../api/reporting.api';
import type { ReportContext, ReportResult } from '../../types/reports-center.types';
import {
  count,
  formatDate,
  formatDateTime,
  formatMinutes,
  optionName,
  orDash,
  statusName,
} from '../../utils/report-format';
import {
  APPROVAL_STATUS_LABELS,
  ATTENDANCE_STATUS_LABELS,
  EMPLOYMENT_STATUS_LABELS,
  EMPLOYMENT_TYPE_LABELS,
  LEAVE_STATUS_LABELS,
} from '../../utils/report-labels';
import { branchFilter, dateFilters, queryRange, queryState } from './report-hook-helpers';

export function useEmployeesReport(context: ReportContext): ReportResult {
  const { applied, draft, access, options } = context;
  const query = useGetEmployeeMasterReportQuery(
    {
      branchId: applied?.branchId ?? null,
      departmentId: applied?.departmentId ?? null,
      status: applied?.employeeStatus ?? null,
      search: applied?.employeeSearch || null,
    },
    { skip: !access.employees || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Employees',
        headers: [
          'Employee #',
          'Name',
          'Department',
          'Job Title',
          'Branch',
          'Status',
          'Type',
          'User Account',
        ],
        groups: [
          { header: 'Employee', fields: ['Name', 'Employee #', 'Department', 'Job Title'] },
          { header: 'Employment', fields: ['Type', 'User Account'] },
        ],
        rows:
          data?.rows.map((row) => [
            row.employeeNumber,
            row.displayName,
            orDash(row.departmentName),
            orDash(row.jobTitleName),
            orDash(row.branchName),
            EMPLOYMENT_STATUS_LABELS[row.employmentStatus] ?? String(row.employmentStatus),
            EMPLOYMENT_TYPE_LABELS[row.employmentType] ?? String(row.employmentType),
            row.hasUserAccount ? 'Yes' : 'No',
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Employee Master Report',
    description: 'A full employee listing with assignment and access details.',
    generatedAt: data?.generatedAt,
    filters: [
      branchFilter(context),
      {
        label: 'Department',
        value: optionName(options.departments, draft.departmentId, 'All departments'),
      },
      {
        label: 'Status',
        value: statusName(EMPLOYMENT_STATUS_LABELS, draft.employeeStatus, 'All statuses'),
      },
    ],
    summary: [
      { label: 'Employees', value: count(data?.totals.employees) },
      { label: 'Active', value: count(data?.totals.activeEmployees) },
      { label: 'With user accounts', value: count(data?.totals.withUserAccounts) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No employees matched the selected filters.',
    csvFilename: 'employee-master-report.csv',
  };
}

export function useAttendanceReport(context: ReportContext): ReportResult {
  const { applied, draft, access, options } = context;
  const query = useGetAttendanceReportQuery(
    {
      ...queryRange(context),
      employeeId: applied?.employeeId ?? null,
      branchId: applied?.branchId ?? null,
    },
    { skip: !access.attendance || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Attendance Detail',
        headers: [
          'Date',
          'Employee',
          'Branch',
          'Location',
          'Status',
          'Check in',
          'Check out',
          'Worked',
        ],
        groups: [
          { header: 'Place', fields: ['Branch', 'Location'] },
          { header: 'Time', fields: ['Check in', 'Check out', 'Worked'] },
        ],
        rows:
          data?.rows.map((row) => [
            formatDate(row.attendanceDate),
            orDash(row.employeeName),
            orDash(row.branchName),
            orDash(row.locationName),
            ATTENDANCE_STATUS_LABELS[row.status] ?? String(row.status),
            formatDateTime(row.checkInAt),
            formatDateTime(row.checkOutAt),
            formatMinutes(row.minutesWorked),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Attendance Register',
    description: 'Daily attendance records with worked-time detail.',
    generatedAt: data?.generatedAt,
    filters: [
      ...dateFilters(context),
      {
        label: 'Employee',
        value: optionName(options.employees, draft.employeeId, 'All employees'),
      },
      branchFilter(context),
    ],
    summary: [
      { label: 'Records', value: count(data?.totals.records) },
      { label: 'Worked time', value: formatMinutes(data?.totals.workedMinutes ?? 0) },
      { label: 'Checked in', value: count(data?.totals.checkedIn) },
      { label: 'Checked out', value: count(data?.totals.checkedOut) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No attendance records were found for the selected range.',
    csvFilename: 'attendance-report.csv',
  };
}

export function useLeaveReport(context: ReportContext): ReportResult {
  const { applied, draft, access, options } = context;
  const query = useGetLeaveRequestsReportQuery(
    {
      ...queryRange(context),
      employeeId: applied?.employeeId ?? null,
      status: applied?.leaveStatus ?? null,
    },
    { skip: !access.leave || !applied },
  );
  const data = query.data;
  const sections = useMemo(
    () => [
      {
        heading: 'Leave Requests',
        headers: [
          'Employee',
          'Leave Type',
          'Paid',
          'Date From',
          'Date To',
          'Days',
          'Manager',
          'Final Status',
        ],
        groups: [
          { header: 'Leave', fields: ['Leave Type', 'Paid'] },
          { header: 'Period', fields: ['Date From', 'Date To', 'Days'] },
          { header: 'Approval', fields: ['Final Status', 'Manager'] },
        ],
        rows:
          data?.rows.map((row) => [
            orDash(row.employeeName),
            row.leaveTypeName,
            row.leaveTypeIsPaid ? 'Yes' : 'No',
            formatDate(row.dateFrom),
            formatDate(row.dateTo),
            String(row.daysCount),
            APPROVAL_STATUS_LABELS[row.managerApprovalStatus] ?? String(row.managerApprovalStatus),
            LEAVE_STATUS_LABELS[row.status] ?? String(row.status),
          ]) ?? [],
      },
    ],
    [data],
  );
  return {
    title: 'Leave Requests Report',
    description: 'Leave activity, approval state, and paid/unpaid classification.',
    generatedAt: data?.generatedAt,
    filters: [
      ...dateFilters(context),
      {
        label: 'Employee',
        value: optionName(options.employees, draft.employeeId, 'All employees'),
      },
      {
        label: 'Status',
        value: statusName(LEAVE_STATUS_LABELS, draft.leaveStatus, 'All statuses'),
      },
    ],
    summary: [
      { label: 'Requests', value: count(data?.totals.requests) },
      { label: 'Days requested', value: count(data?.totals.daysRequested) },
      { label: 'Approved', value: count(data?.totals.approved) },
      { label: 'Pending', value: count(data?.totals.pending) },
    ],
    sections,
    ...queryState(query),
    emptyMessage: 'No leave requests matched the selected filters.',
    csvFilename: 'leave-requests-report.csv',
  };
}
