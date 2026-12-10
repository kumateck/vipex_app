import { sql } from 'drizzle-orm';
import { AttendanceStatus, LeaveRequestStatus } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { branchIs, day, equalsIf, stamp, within } from '../sql';
import type { CatalogReportDefinition, CatalogScope } from '../types';

const attendanceWhere = (scope: CatalogScope) => sql`
  a.company_id = ${scope.companyId} ${within(sql`a.attendance_date`, scope)}
  ${branchIs(sql`a.branch_id`, scope)} ${equalsIf(sql`a.employee_id`, scope.employeeId)}`;

/** Attendance records with one status (absent or late) in the range. */
function recordsWithStatus(scope: CatalogScope, status: number) {
  return sql`
    SELECT ${day(sql`a.attendance_date`)} AS "date", e.display_name AS "employeeName",
      e.employee_number AS "employeeNumber", d.name AS "departmentName", b.name AS "branchName",
      ${stamp(sql`a.check_in_at`)} AS "checkInAt", ${stamp(sql`a.check_out_at`)} AS "checkOutAt",
      a.minutes_worked AS "minutesWorked", a.source, a.notes
    FROM attendance_records a
    JOIN employees e ON e.id = a.employee_id
    LEFT JOIN departments d ON d.id = e.department_id
    LEFT JOIN branches b ON b.id = a.branch_id
    WHERE ${attendanceWhere(scope)} AND a.status = ${status}
    ORDER BY a.attendance_date, e.display_name, a.id`;
}

/** Days per status and worked minutes, per employee (and month when `byMonth`). */
function employeeTotals(scope: CatalogScope, byMonth: boolean) {
  const month = byMonth ? sql`to_char(a.attendance_date, 'YYYY-MM')` : sql`NULL::text`;
  const days = (status: number) => sql`count(*) FILTER (WHERE a.status = ${status})::int`;
  return sql`
    SELECT ${month} AS "month", e.display_name AS "employeeName",
      e.employee_number AS "employeeNumber", min(b.name) AS "branchName",
      count(*)::int AS "records", ${days(AttendanceStatus.PRESENT)} AS "present",
      ${days(AttendanceStatus.LATE)} AS "late", ${days(AttendanceStatus.ABSENT)} AS "absent",
      ${days(AttendanceStatus.HALF_DAY)} AS "halfDay", ${days(AttendanceStatus.LEAVE)} AS "leave",
      ${days(AttendanceStatus.OFF_DAY)} AS "offDay",
      coalesce(sum(a.minutes_worked), 0)::int AS "minutesWorked",
      count(a.minutes_worked) FILTER (WHERE a.minutes_worked > 0)::int AS "workedDays"
    FROM attendance_records a
    JOIN employees e ON e.id = a.employee_id
    LEFT JOIN branches b ON b.id = a.branch_id
    WHERE ${attendanceWhere(scope)}
    GROUP BY ${month}, e.id
    ORDER BY 1, e.display_name, e.id`;
}

const leaveWhere = (scope: CatalogScope) => sql`
  r.company_id = ${scope.companyId}
  AND r.date_from < ${scope.until!.toISOString()}::timestamp
  AND r.date_to >= ${scope.from!.toISOString()}::timestamp
  ${branchIs(sql`e.branch_id`, scope)} ${equalsIf(sql`r.employee_id`, scope.employeeId)}`;

/** Leave days per employee and leave type, by final status. */
function leaveByEmployee(scope: CatalogScope) {
  const daysWhere = (status: number) =>
    sql`coalesce(sum(r.days_count) FILTER (WHERE r.status = ${status}), 0)::float8`;
  return sql`
    SELECT e.display_name AS "employeeName", e.employee_number AS "employeeNumber",
      b.name AS "branchName", t.name AS "leaveTypeName", t.is_paid AS "isPaid",
      count(*)::int AS "requests", coalesce(sum(r.days_count), 0)::float8 AS "daysRequested",
      ${daysWhere(LeaveRequestStatus.APPROVED)} AS "daysApproved",
      ${daysWhere(LeaveRequestStatus.PENDING)} AS "daysPending",
      ${daysWhere(LeaveRequestStatus.REJECTED)} AS "daysRejected"
    FROM leave_requests r
    JOIN employees e ON e.id = r.employee_id
    JOIN leave_types t ON t.id = r.leave_type_id
    LEFT JOIN branches b ON b.id = e.branch_id
    WHERE ${leaveWhere(scope)}
    GROUP BY e.id, b.name, t.id
    ORDER BY e.display_name, e.id, t.name`;
}

/** Leave requests in the range with both approval steps and how long pending ones have waited. */
function leaveApprovals(scope: CatalogScope) {
  return sql`
    SELECT e.display_name AS "employeeName", e.employee_number AS "employeeNumber",
      b.name AS "branchName", t.name AS "leaveTypeName",
      ${day(sql`r.date_from`)} AS "dateFrom", ${day(sql`r.date_to`)} AS "dateTo",
      r.days_count::float8 AS "days", r.manager_approval_status::int AS "managerStatus",
      r.status::int AS "status", ${stamp(sql`r.created_at`)} AS "requestedAt",
      ${stamp(sql`r.approved_at`)} AS "approvedAt", r.rejection_reason AS "rejectionReason",
      floor(extract(epoch FROM (${scope.now.toISOString()}::timestamp - r.created_at)) / 86400)::int AS "daysWaiting"
    FROM leave_requests r
    JOIN employees e ON e.id = r.employee_id
    JOIN leave_types t ON t.id = r.leave_type_id
    LEFT JOIN branches b ON b.id = e.branch_id
    WHERE ${leaveWhere(scope)}
    ORDER BY r.status, r.created_at, r.id`;
}

const hr = (
  key: string,
  summary: string,
  permission: string,
  query: CatalogReportDefinition['query'],
): CatalogReportDefinition => ({ key, summary, permission, query, module: 'hr', dated: true });

export const ATTENDANCE_CATALOG_REPORTS: CatalogReportDefinition[] = [
  hr(
    'attendance-absence',
    'Absent days in a date range',
    PermissionKeys.CanViewReportAttendanceAbsence,
    (s) => recordsWithStatus(s, AttendanceStatus.ABSENT),
  ),
  hr(
    'attendance-late',
    'Late arrivals in a date range',
    PermissionKeys.CanViewReportAttendanceLate,
    (s) => recordsWithStatus(s, AttendanceStatus.LATE),
  ),
  hr(
    'attendance-monthly',
    'Attendance days per employee and month',
    PermissionKeys.CanViewReportAttendanceMonthly,
    (s) => employeeTotals(s, true),
  ),
  hr(
    'attendance-worked-hours',
    'Worked time per employee in a date range',
    PermissionKeys.CanViewReportAttendanceWorkedHours,
    (s) => employeeTotals(s, false),
  ),
  hr(
    'leave-by-employee',
    'Leave days per employee and leave type',
    PermissionKeys.CanViewReportLeaveByEmployee,
    leaveByEmployee,
  ),
  hr(
    'leave-status',
    'Leave requests by approval status',
    PermissionKeys.CanViewReportLeaveStatus,
    leaveApprovals,
  ),
];
