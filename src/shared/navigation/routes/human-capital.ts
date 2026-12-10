import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const HUMAN_CAPITAL_ROUTES: Route = {
  title: 'Human Capital',
  menu: [
    {
      title: 'Payroll Operations',
      icon: 'BadgeDollarSign',
      items: [
        {
          title: 'Compensation Setup',
          url: '/payroll/compensation',
          permissionKey: PermissionKeys.CanReadCompensation,
        },
        {
          title: 'Payroll Groups',
          url: '/payroll/groups',
          permissionKey: PermissionKeys.CanReadPayrollGroups,
        },
        {
          title: 'Payroll Cycles',
          url: '/payroll/cycles',
          permissionKey: PermissionKeys.CanListPayrollCycles,
        },
        {
          title: 'Payroll Inputs',
          url: '/payroll/inputs',
          permissionKey: PermissionKeys.CanReadPayrollInputs,
        },
      ],
    },
    {
      title: 'Employee Administration',
      url: '/hr/employees',
      icon: 'Briefcase',
      permissionKey: PermissionKeys.CanListEmployees,
    },
    {
      title: 'Department Administration',
      url: '/hr/departments',
      icon: 'Network',
      permissionKey: PermissionKeys.CanReadDepartments,
    },
    {
      title: 'Job Title Administration',
      url: '/hr/job-titles',
      icon: 'UserCog',
      permissionKey: PermissionKeys.CanReadJobTitles,
    },
    {
      title: 'Attendance Management',
      url: '/hr/attendance',
      icon: 'Clock3',
      permissionKey: PermissionKeys.CanReadAttendance,
    },
    {
      title: 'Leave Management',
      icon: 'CalendarDays',
      items: [
        {
          title: 'Leave Requests',
          url: '/hr/leave/requests',
          permissionKey: PermissionKeys.CanReadLeaveRequests,
        },
        {
          title: 'Leave Types',
          url: '/hr/leave/types',
          permissionKey: PermissionKeys.CanReadLeaveTypes,
        },
        {
          title: 'Leave History',
          url: '/hr/leave/history',
          permissionKey: PermissionKeys.CanReadLeaveRequests,
        },
      ],
    },
  ],
};
