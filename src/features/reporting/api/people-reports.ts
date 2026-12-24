import { api } from '@/services/api';
import type {
  EmployeeMasterReport,
  AttendanceReport,
  LeaveRequestsReport,
  PayrollRegisterReport,
  PayrollOvertimeReport,
  PayrollAdjustmentsReport,
  PayrollJournalReconciliationReport,
} from './types';

export const peopleReportsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getEmployeeMasterReport: builder.query<
      EmployeeMasterReport,
      {
        branchId?: string | null;
        departmentId?: string | null;
        status?: number | null;
        search?: string | null;
      }
    >({
      query: (params) => ({
        url: '/reports/employees',
        params,
      }),
    }),
    getAttendanceReport: builder.query<
      AttendanceReport,
      {
        from: string;
        to: string;
        employeeId?: string | null;
        branchId?: string | null;
      }
    >({
      query: (params) => ({
        url: '/reports/attendance',
        params,
      }),
    }),
    getLeaveRequestsReport: builder.query<
      LeaveRequestsReport,
      {
        from: string;
        to: string;
        employeeId?: string | null;
        status?: number | null;
      }
    >({
      query: (params) => ({
        url: '/reports/leave-requests',
        params,
      }),
    }),
    getPayrollRegisterReport: builder.query<PayrollRegisterReport, { payrollCycleId: string }>({
      query: (params) => ({
        url: '/reports/payroll-register',
        params,
      }),
    }),
    getPayrollOvertimeReport: builder.query<PayrollOvertimeReport, { payrollCycleId: string }>({
      query: (params) => ({
        url: '/reports/payroll-overtime',
        params,
      }),
    }),
    getPayrollAdjustmentsReport: builder.query<
      PayrollAdjustmentsReport,
      { payrollCycleId: string }
    >({
      query: (params) => ({
        url: '/reports/payroll-adjustments',
        params,
      }),
    }),
    getPayrollJournalReconciliationReport: builder.query<
      PayrollJournalReconciliationReport,
      { payrollCycleId: string }
    >({
      query: (params) => ({
        url: '/reports/payroll-journal-reconciliation',
        params,
      }),
    }),
  }),
});
