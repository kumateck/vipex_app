import { PermissionKeys } from '@/shared/permissions/constants';
import type { MenuItem } from '../types';

export const REPORTS_WORKFORCE_CUSTOMERS: MenuItem[] = [
  {
    title: 'Workforce Administration Reports',
    icon: 'Users',
    items: [
      {
        title: 'Employee Master List',
        url: '/reports/hr/master-list',
        permissionKey: PermissionKeys.CanViewReportHrMasterList,
      },
      {
        title: 'Employee Profile Sheet',
        url: '/reports/hr/profile-sheet',
        permissionKey: PermissionKeys.CanViewReportHrProfileSheet,
      },
      {
        title: 'Employee Contact List',
        url: '/reports/hr/contact-list',
        permissionKey: PermissionKeys.CanViewReportHrContactList,
      },
      {
        title: 'Employee by Department',
        url: '/reports/hr/by-department',
        permissionKey: PermissionKeys.CanViewReportHrByDepartment,
      },
      {
        title: 'Employee by Job Title',
        url: '/reports/hr/by-job-title',
        permissionKey: PermissionKeys.CanViewReportHrByJobTitle,
      },
      {
        title: 'Employee by Status',
        url: '/reports/hr/by-status',
        permissionKey: PermissionKeys.CanViewReportHrByStatus,
      },
      {
        title: 'New Hires',
        url: '/reports/hr/new-hires',
        permissionKey: PermissionKeys.CanViewReportHrNewHires,
      },
      {
        title: 'Confirmed Employees',
        url: '/reports/hr/confirmed',
        permissionKey: PermissionKeys.CanViewReportHrConfirmed,
      },
      {
        title: 'Terminated/Resigned',
        url: '/reports/hr/terminated',
        permissionKey: PermissionKeys.CanViewReportHrTerminated,
      },
      {
        title: 'Manager-Subordinate',
        url: '/reports/hr/hierarchy',
        permissionKey: PermissionKeys.CanViewReportHrHierarchy,
      },
    ],
  },

  {
    title: 'Attendance & Leave',
    icon: 'CalendarCheck',
    items: [
      {
        title: 'Daily Attendance',
        url: '/reports/attendance/daily',
        permissionKey: PermissionKeys.CanViewReportAttendanceDaily,
      },
      {
        title: 'Monthly Attendance',
        url: '/reports/attendance/monthly',
        permissionKey: PermissionKeys.CanViewReportAttendanceMonthly,
      },
      {
        title: 'Late Arrivals',
        url: '/reports/attendance/late',
        permissionKey: PermissionKeys.CanViewReportAttendanceLate,
      },
      {
        title: 'Absence Report',
        url: '/reports/attendance/absence',
        permissionKey: PermissionKeys.CanViewReportAttendanceAbsence,
      },
      {
        title: 'Worked Hours',
        url: '/reports/attendance/worked-hours',
        permissionKey: PermissionKeys.CanViewReportAttendanceWorkedHours,
      },
      {
        title: 'Check-in/Out Details',
        url: '/reports/attendance/checkin-checkout',
        permissionKey: PermissionKeys.CanViewReportAttendanceCheckinCheckout,
      },
      {
        title: 'Leave Requests',
        url: '/reports/leave/requests',
        permissionKey: PermissionKeys.CanViewReportLeaveRequests,
      },
      {
        title: 'Leave Approval Status',
        url: '/reports/leave/status',
        permissionKey: PermissionKeys.CanViewReportLeaveStatus,
      },
      {
        title: 'Leave by Employee',
        url: '/reports/leave/by-employee',
        permissionKey: PermissionKeys.CanViewReportLeaveByEmployee,
      },
      {
        title: 'Leave Calendar',
        url: '/reports/leave/calendar',
        permissionKey: PermissionKeys.CanViewReportLeaveCalendar,
      },
    ],
  },

  {
    title: 'Expenses & Cash',
    icon: 'Receipt',
    items: [
      {
        title: 'Expense Requests',
        url: '/reports/expenses/requests',
        permissionKey: PermissionKeys.CanViewReportExpensesRequests,
      },
      {
        title: 'Approved Expenses',
        url: '/reports/expenses/approved',
        permissionKey: PermissionKeys.CanViewReportExpensesApproved,
      },
      {
        title: 'Paid Expenses',
        url: '/reports/expenses/paid',
        permissionKey: PermissionKeys.CanViewReportExpensesPaid,
      },
      {
        title: 'Unpaid Expenses',
        url: '/reports/expenses/unpaid',
        permissionKey: PermissionKeys.CanViewReportExpensesUnpaid,
      },
      {
        title: 'Expense by Category',
        url: '/reports/expenses/by-category',
        permissionKey: PermissionKeys.CanViewReportExpensesByCategory,
      },
      {
        title: 'Cash Confirmation',
        url: '/reports/cash/daily-confirmation',
        permissionKey: PermissionKeys.CanViewReportCashDailyConfirmation,
      },
      {
        title: 'Cash Variance',
        url: '/reports/cash/variance',
        permissionKey: PermissionKeys.CanViewReportCashVariance,
      },
      {
        title: 'Cash Overage',
        url: '/reports/cash/overage',
        permissionKey: PermissionKeys.CanViewReportCashOverage,
      },
      {
        title: 'Cash Shortage',
        url: '/reports/cash/shortage',
        permissionKey: PermissionKeys.CanViewReportCashShortage,
      },
    ],
  },

  {
    title: 'Customer Insights',
    icon: 'UserRound',
    items: [
      {
        title: 'Customer Master List',
        url: '/reports/customers/master-list',
        permissionKey: PermissionKeys.CanViewReportCustomersMasterList,
      },
      {
        title: 'Customer Statement',
        url: '/reports/customers/statement',
        permissionKey: PermissionKeys.CanViewReportCustomersStatement,
      },
      {
        title: 'Customer Transactions',
        url: '/reports/customers/transactions',
        permissionKey: PermissionKeys.CanViewReportCustomersTransactions,
      },
      {
        title: 'Customer Payments',
        url: '/reports/customers/payments',
        permissionKey: PermissionKeys.CanViewReportCustomersPayments,
      },
      {
        title: 'Customer Credit Summary',
        url: '/reports/customers/credit-summary',
        permissionKey: PermissionKeys.CanViewReportCustomersCreditSummary,
      },
      {
        title: 'Customer Aging',
        url: '/reports/customers/aging',
        permissionKey: PermissionKeys.CanViewReportCustomersAging,
      },
      {
        title: 'Customer Overdue Balances',
        url: '/reports/customers/overdue',
        permissionKey: PermissionKeys.CanViewReportCustomersAging,
      },
      {
        title: 'Top Customers',
        url: '/reports/customers/top',
        permissionKey: PermissionKeys.CanViewReportCustomersTop,
      },
      {
        title: 'Inactive Customers',
        url: '/reports/customers/inactive',
        permissionKey: PermissionKeys.CanViewReportCustomersInactive,
      },
    ],
  },
];
