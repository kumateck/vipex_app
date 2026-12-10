import {
  ApprovalStatus,
  AttendanceStatus,
  CashConfirmationStatus,
  EmploymentStatus,
  EmploymentType,
  ExpenseFundingSource,
  ExpenseRequestStatus,
  LeaveRequestStatus,
  ParcelStatus,
} from '@/db/schemas/enums';
import type { LiveReportKey } from '../types/reports-center.types';

export const REPORT_LABELS: Record<LiveReportKey, string> = {
  employees: 'Employee Master',
  attendance: 'Attendance Register',
  leave: 'Leave Requests',
  'payroll-register': 'Payroll Register',
  'payroll-overtime': 'Payroll Overtime',
  'payroll-adjustments': 'Payroll Adjustments',
  'payroll-journal-reconciliation': 'Payroll Journal Reconciliation',
  'customer-statement': 'Customer Statement',
  'parcel-status': 'Parcel Status Summary',
  'sticker-print-usage': 'Sticker Print Usage',
  'delivery-performance': 'Delivery Performance',
  'shift-revenue': 'Shift Revenue',
  'branch-profitability': 'Branch Profitability',
  'credit-exposure': 'Credit Exposure',
  'customer-credit-aging-detail': 'Customer Credit Aging Detail',
  'tobepaid-outstanding': 'To-Be-Paid Outstanding',
  'tobepaid-collections-reconciliation': 'To-Be-Paid Collections Reconciliation',
  'storage-waivers': 'Storage Waivers (Accounting)',
  'daily-cash-confirmations': 'Daily Cash Confirmations',
  'expense-by-category': 'Expense by Category',
};

export const CREDIT_AGING_BUCKET_LABELS: Record<string, string> = {
  current: 'Current',
  '1-30': '1-30 days',
  '31-60': '31-60 days',
  '61-90': '61-90 days',
  '91+': '91+ days',
};

export const CASH_CONFIRMATION_STATUS_LABELS: Record<number, string> = {
  [CashConfirmationStatus.DRAFT]: 'Draft',
  [CashConfirmationStatus.CONFIRMED]: 'Confirmed',
  [CashConfirmationStatus.POSTED]: 'Posted',
};

export const EXPENSE_REQUEST_STATUS_LABELS: Record<number, string> = {
  [ExpenseRequestStatus.RECORDED]: 'Recorded',
  [ExpenseRequestStatus.SUBMITTED]: 'Submitted',
  [ExpenseRequestStatus.APPROVED]: 'Approved',
  [ExpenseRequestStatus.REJECTED]: 'Rejected',
  [ExpenseRequestStatus.PAID]: 'Paid',
  [ExpenseRequestStatus.POSTED]: 'Posted',
};

export const EXPENSE_FUNDING_SOURCE_LABELS: Record<number, string> = {
  [ExpenseFundingSource.PETTY_CASH]: 'Petty cash',
  [ExpenseFundingSource.SALES_CASH]: 'Sales cash',
  [ExpenseFundingSource.COMPANY_BANK]: 'Company bank',
};

export const EMPLOYMENT_STATUS_LABELS: Record<number, string> = {
  [EmploymentStatus.ACTIVE]: 'Active',
  [EmploymentStatus.PROBATION]: 'Probation',
  [EmploymentStatus.SUSPENDED]: 'Suspended',
  [EmploymentStatus.RESIGNED]: 'Resigned',
  [EmploymentStatus.TERMINATED]: 'Terminated',
  [EmploymentStatus.INACTIVE]: 'Inactive',
};

export const EMPLOYMENT_TYPE_LABELS: Record<number, string> = {
  [EmploymentType.FULL_TIME]: 'Full time',
  [EmploymentType.PART_TIME]: 'Part time',
  [EmploymentType.CONTRACT]: 'Contract',
  [EmploymentType.INTERN]: 'Intern',
  [EmploymentType.CASUAL]: 'Casual',
};

export const ATTENDANCE_STATUS_LABELS: Record<number, string> = {
  [AttendanceStatus.PRESENT]: 'Present',
  [AttendanceStatus.ABSENT]: 'Absent',
  [AttendanceStatus.LATE]: 'Late',
  [AttendanceStatus.HALF_DAY]: 'Half day',
  [AttendanceStatus.LEAVE]: 'Leave',
  [AttendanceStatus.OFF_DAY]: 'Off day',
};

export const LEAVE_STATUS_LABELS: Record<number, string> = {
  [LeaveRequestStatus.PENDING]: 'Pending',
  [LeaveRequestStatus.APPROVED]: 'Approved',
  [LeaveRequestStatus.REJECTED]: 'Rejected',
  [LeaveRequestStatus.CANCELLED]: 'Cancelled',
};

export const APPROVAL_STATUS_LABELS: Record<number, string> = {
  [ApprovalStatus.PENDING]: 'Pending',
  [ApprovalStatus.APPROVED]: 'Approved',
  [ApprovalStatus.REJECTED]: 'Rejected',
};

export const PARCEL_STATUS_LABELS: Record<number, string> = {
  [ParcelStatus.CREATED]: 'Created',
  [ParcelStatus.PROCESSED]: 'Processed',
  [ParcelStatus.IN_TRANSIT]: 'In transit',
  [ParcelStatus.ARRIVED_AT_DESTINATION]: 'Arrived at destination',
  [ParcelStatus.CUSTOMER_CONTACTED]: 'Customer contacted',
  [ParcelStatus.AWAITING_PICKUP]: 'Awaiting pickup',
  [ParcelStatus.DELIVERED_BY_OFFICE]: 'Delivered by office',
  [ParcelStatus.HOME_DELIVERY_REQUESTED]: 'Home delivery requested',
  [ParcelStatus.ADDRESS_COLLECTED]: 'Address collected',
  [ParcelStatus.DISPATCHED]: 'Dispatched',
  [ParcelStatus.RIDER_GIVEN_PARCEL_TO_CUSTOMER]: 'Rider gave parcel to customer',
  [ParcelStatus.DELIVERED_AT_HOME]: 'Delivered at home',
  [ParcelStatus.RETURNED_TO_OFFICE]: 'Returned by rider',
  [ParcelStatus.RETURNED_TO_SENDER]: 'Returned to sender',
  [ParcelStatus.RETURN_TO_SOURCE]: 'Return to source',
  [ParcelStatus.CANCELLED]: 'Cancelled',
  [ParcelStatus.DISCREPANCY]: 'Discrepancy',
  [ParcelStatus.AGED_IN_WAREHOUSE]: 'Aged in warehouse',
  [ParcelStatus.DISPOSED_BY_SALE]: 'Disposed by sale',
  [ParcelStatus.DISPOSED_BY_DESTRUCTION]: 'Disposed by destruction',
  [ParcelStatus.DISPOSED_BY_DONATION]: 'Disposed by donation',
};
