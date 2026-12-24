import { Elysia, t } from 'elysia';
import { UUID } from '@/server/schemas/common';
import {
  authPlugin,
  requireAuth,
  requireModuleEnabled,
  requirePermissions,
} from '@/server/plugins/auth';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  getAttendanceReportSvc,
  getEmployeeMasterReportSvc,
  getLeaveRequestsReportSvc,
  getPayrollAdjustmentsReportSvc,
  getPayrollOvertimeReportSvc,
  getPayrollRegisterReportSvc,
} from '../service';

export const peopleReportRoutes = new Elysia({ name: 'reporting-people' })
  .use(authPlugin)
  .get(
    '/employees',
    async ({ user, query }) =>
      getEmployeeMasterReportSvc({
        companyId: user!.companyId!,
        branchId: query.branchId ?? null,
        departmentId: query.departmentId ?? null,
        status: query.status ?? null,
        search: query.search ?? null,
      }),
    {
      query: t.Object({
        branchId: t.Optional(UUID),
        departmentId: t.Optional(UUID),
        status: t.Optional(t.Number()),
        search: t.Optional(t.String()),
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('hr'),
        requirePermissions(PermissionKeys.CanListEmployees),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Employee master report',
        operationId: 'getEmployeeMasterReport',
      },
    },
  )
  .get(
    '/attendance',
    async ({ user, query }) =>
      getAttendanceReportSvc({
        companyId: user!.companyId!,
        from: query.from,
        to: query.to,
        employeeId: query.employeeId ?? null,
        branchId: query.branchId ?? null,
      }),
    {
      query: t.Object({
        from: t.String({ format: 'date' }),
        to: t.String({ format: 'date' }),
        employeeId: t.Optional(UUID),
        branchId: t.Optional(UUID),
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('hr'),
        requirePermissions(PermissionKeys.CanListAttendance),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Attendance report',
        operationId: 'getAttendanceReport',
      },
    },
  )
  .get(
    '/leave-requests',
    async ({ user, query }) =>
      getLeaveRequestsReportSvc({
        companyId: user!.companyId!,
        from: query.from,
        to: query.to,
        employeeId: query.employeeId ?? null,
        status: query.status ?? null,
      }),
    {
      query: t.Object({
        from: t.String({ format: 'date' }),
        to: t.String({ format: 'date' }),
        employeeId: t.Optional(UUID),
        status: t.Optional(t.Number()),
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('hr'),
        requirePermissions(PermissionKeys.CanListLeaveRequests),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Leave requests report',
        operationId: 'getLeaveRequestsReport',
      },
    },
  )
  .get(
    '/payroll-register',
    async ({ user, query }) =>
      getPayrollRegisterReportSvc({
        companyId: user!.companyId!,
        payrollCycleId: query.payrollCycleId,
      }),
    {
      query: t.Object({
        payrollCycleId: UUID,
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('payroll'),
        requirePermissions(PermissionKeys.CanReadPayrollRun),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Payroll register report',
        operationId: 'getPayrollRegisterReport',
      },
    },
  )
  .get(
    '/payroll-overtime',
    async ({ user, query }) =>
      getPayrollOvertimeReportSvc({
        companyId: user!.companyId!,
        payrollCycleId: query.payrollCycleId,
      }),
    {
      query: t.Object({
        payrollCycleId: UUID,
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('payroll'),
        requirePermissions(PermissionKeys.CanReadPayrollInputs),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Payroll overtime report',
        operationId: 'getPayrollOvertimeReport',
      },
    },
  )
  .get(
    '/payroll-adjustments',
    async ({ user, query }) =>
      getPayrollAdjustmentsReportSvc({
        companyId: user!.companyId!,
        payrollCycleId: query.payrollCycleId,
      }),
    {
      query: t.Object({
        payrollCycleId: UUID,
      }),
      beforeHandle: [
        requireAuth(),
        requireModuleEnabled('payroll'),
        requirePermissions(PermissionKeys.CanReadPayrollInputs),
      ],
      detail: {
        tags: ['Reporting'],
        summary: 'Payroll manual adjustments report',
        operationId: 'getPayrollAdjustmentsReport',
      },
    },
  );
