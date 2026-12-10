import {
  useGetAttendanceReportQuery,
  useGetEmployeeMasterReportQuery,
  useGetLeaveRequestsReportQuery,
  useGetPayrollAdjustmentsReportQuery,
  useGetPayrollOvertimeReportQuery,
  useGetPayrollRegisterReportQuery,
} from '@/features/reporting/api/reporting.api';
import { PermissionKeys } from '@/shared/permissions/constants';
import { combineDashboardQueries, gated } from '../utils/dashboard-queries';
import { formatMoneyPsw, formatPercent } from '../utils/formatters';
import { useDashboardScope } from './use-dashboard-scope';
import { usePayrollCycleChoice } from './use-payroll-cycle-choice';

/** HR manager dashboard data: headcount, attendance, leave and payroll inputs for one cycle. */
export function useHrManagerDashboard() {
  const scope = useDashboardScope();
  const { permissions, skip, from, to, branchId } = scope;
  const canViewEmployees = permissions.has(PermissionKeys.CanListEmployees);
  const canViewAttendance = permissions.has(PermissionKeys.CanListAttendance);
  const canViewLeave = permissions.has(PermissionKeys.CanListLeaveRequests);
  const canViewPayrollRun = permissions.has(PermissionKeys.CanReadPayrollRun);
  const canViewPayrollInputs = permissions.has(PermissionKeys.CanReadPayrollInputs);
  const canViewPayrollCycles = permissions.has(PermissionKeys.CanListPayrollCycles);
  const cycle = usePayrollCycleChoice(canViewPayrollCycles);
  const cycleArgs = { payrollCycleId: cycle.selectedId ?? '' };
  const noCycle = !cycle.selectedId;

  const employeeReport = useGetEmployeeMasterReportQuery(
    { branchId, departmentId: null, status: null, search: null },
    { skip: skip || !canViewEmployees },
  );
  const attendanceReport = useGetAttendanceReportQuery(
    { from, to, employeeId: null, branchId },
    { skip: skip || !canViewAttendance },
  );
  const leaveReport = useGetLeaveRequestsReportQuery(
    { from, to, employeeId: null, status: null },
    { skip: skip || !canViewLeave },
  );
  const payrollRegister = useGetPayrollRegisterReportQuery(cycleArgs, {
    skip: skip || !canViewPayrollRun || noCycle,
  });
  const payrollOvertime = useGetPayrollOvertimeReportQuery(cycleArgs, {
    skip: skip || !canViewPayrollInputs || noCycle,
  });
  const payrollAdjustments = useGetPayrollAdjustmentsReportQuery(cycleArgs, {
    skip: skip || !canViewPayrollInputs || noCycle,
  });
  const state = combineDashboardQueries([
    employeeReport,
    attendanceReport,
    leaveReport,
    payrollRegister,
    payrollOvertime,
    payrollAdjustments,
  ]);

  const employees = employeeReport.data?.totals;
  const attendance = attendanceReport.data?.totals;
  const leave = leaveReport.data?.totals;
  const register = payrollRegister.data?.totals;
  const overtime = payrollOvertime.data?.totals;
  const adjustments = payrollAdjustments.data?.totals;
  const compliance = attendance?.records ? (attendance.checkedOut ?? 0) / attendance.records : 0;
  const adjustmentsNetPsw =
    Number(adjustments?.earningsPsw ?? 0) - Number(adjustments?.deductionsPsw ?? 0);

  const metrics = [
    { label: 'Headcount', value: gated(canViewEmployees, employees?.employees ?? 0) },
    { label: 'Active Employees', value: gated(canViewEmployees, employees?.activeEmployees ?? 0) },
    { label: 'Attendance Compliance', value: gated(canViewAttendance, formatPercent(compliance)) },
    { label: 'Leave Backlog', value: gated(canViewLeave, leave?.pending ?? 0) },
    {
      label: 'Overtime Estimate',
      value: gated(canViewPayrollInputs, formatMoneyPsw(overtime?.estimatedAmountPsw)),
    },
    {
      label: 'Adjustment Net',
      value: gated(canViewPayrollInputs, formatMoneyPsw(adjustmentsNetPsw)),
    },
  ];
  const attendanceChartData = [
    { label: 'Records', value: attendance?.records ?? 0 },
    { label: 'Checked In', value: attendance?.checkedIn ?? 0 },
    { label: 'Checked Out', value: attendance?.checkedOut ?? 0 },
  ];
  const workloadChartData = [
    { label: 'Overtime Rows', value: overtime?.rows ?? 0 },
    { label: 'Adjustments Rows', value: adjustments?.rows ?? 0 },
    { label: 'Leave Pending', value: leave?.pending ?? 0 },
  ];
  const attendanceRows = [
    { label: 'Attendance records', value: gated(canViewAttendance, attendance?.records ?? 0) },
    { label: 'Checked in', value: gated(canViewAttendance, attendance?.checkedIn ?? 0) },
    { label: 'Checked out', value: gated(canViewAttendance, attendance?.checkedOut ?? 0) },
    { label: 'Leave requests', value: gated(canViewLeave, leave?.requests ?? 0) },
    { label: 'Leave days requested', value: gated(canViewLeave, leave?.daysRequested ?? 0) },
  ];
  const payrollRows = [
    {
      label: 'Payroll net pay',
      value: gated(canViewPayrollRun, formatMoneyPsw(register?.netPayPsw)),
    },
    { label: 'Payroll employees', value: gated(canViewPayrollRun, register?.employees ?? 0) },
    { label: 'Overtime rows', value: gated(canViewPayrollInputs, overtime?.rows ?? 0) },
    {
      label: 'Overtime minutes',
      value: gated(canViewPayrollInputs, overtime?.overtimeMinutes ?? 0),
    },
    { label: 'Adjustment rows', value: gated(canViewPayrollInputs, adjustments?.rows ?? 0) },
  ];

  return {
    scope,
    ...state,
    cycle,
    canViewPayrollCycles,
    metrics,
    attendanceChartData,
    workloadChartData,
    attendanceRows,
    payrollRows,
  };
}
