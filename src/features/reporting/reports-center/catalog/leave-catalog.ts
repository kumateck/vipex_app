import { PermissionKeys } from '@/shared/permissions/constants';
import { LeaveRequestStatus } from '@/db/schemas/enums';
import { formatDate, formatDateTime } from '../utils/report-format';
import { APPROVAL_STATUS_LABELS, LEAVE_STATUS_LABELS } from '../utils/report-labels';
import { EMPLOYEE, EMPLOYEE_GROUP, FILTERS } from './attendance-catalog';
import { defineCatalogReport } from './catalog.types';
import { countWhere, groupRows, label, section, sum, text, whole, yesNo } from './catalog-table';

/** Leave per employee and type, and requests with approval state (server: `areas/attendance.ts`). */
interface LeaveTotalsRow {
  employeeName: string;
  employeeNumber: string;
  branchName: string | null;
  leaveTypeName: string;
  isPaid: boolean;
  requests: number;
  daysRequested: number;
  daysApproved: number;
  daysPending: number;
  daysRejected: number;
}
interface LeaveApprovalRow {
  employeeName: string;
  employeeNumber: string;
  branchName: string | null;
  leaveTypeName: string;
  dateFrom: string;
  dateTo: string;
  days: number;
  managerStatus: number;
  status: number;
  requestedAt: string | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  daysWaiting: number;
}

export const LEAVE_CATALOG = [
  defineCatalogReport<LeaveTotalsRow>({
    key: 'leave-by-employee',
    label: 'Leave by Employee',
    description: 'Leave requested, approved, pending and rejected per employee and leave type.',
    permission: PermissionKeys.CanViewReportLeaveByEmployee,
    filters: FILTERS,
    build: (rows) => ({
      summary: [
        { label: 'Employees', value: whole(groupRows(rows, (r) => r.employeeNumber).length) },
        { label: 'Days requested', value: whole(sum(rows, (r) => r.daysRequested)) },
        { label: 'Days approved', value: whole(sum(rows, (r) => r.daysApproved)) },
        { label: 'Days pending', value: whole(sum(rows, (r) => r.daysPending)) },
      ],
      sections: [
        section(
          'Leave by Employee',
          rows,
          [
            ...EMPLOYEE<LeaveTotalsRow>(),
            ['Branch', (r) => text(r.branchName)],
            ['Leave Type', (r) => r.leaveTypeName],
            ['Paid', (r) => yesNo(r.isPaid)],
            ['Requests', (r) => whole(r.requests)],
            ['Days Requested', (r) => whole(r.daysRequested)],
            ['Approved', (r) => whole(r.daysApproved)],
            ['Pending', (r) => whole(r.daysPending)],
            ['Rejected', (r) => whole(r.daysRejected)],
          ],
          [EMPLOYEE_GROUP, { header: 'Leave', fields: ['Leave Type', 'Paid'] }],
        ),
      ],
    }),
    emptyMessage: 'No leave was requested in the selected range.',
  }),
  defineCatalogReport<LeaveApprovalRow>({
    key: 'leave-status',
    label: 'Leave Approval Status',
    description:
      'Leave requests by manager and final approval, with how long pending ones have waited.',
    permission: PermissionKeys.CanViewReportLeaveStatus,
    filters: FILTERS,
    build: (rows) => {
      const pending = (r: LeaveApprovalRow) => r.status === LeaveRequestStatus.PENDING;
      return {
        summary: [
          { label: 'Requests', value: whole(rows.length) },
          { label: 'Pending', value: whole(countWhere(rows, pending)) },
          {
            label: 'Pending over 3 days',
            value: whole(countWhere(rows, (r) => pending(r) && r.daysWaiting > 3)),
          },
        ],
        sections: [
          section(
            'By Status',
            groupRows(
              rows,
              (r) =>
                `${label(LEAVE_STATUS_LABELS, r.status)} · manager ${label(APPROVAL_STATUS_LABELS, r.managerStatus).toLowerCase()}`,
            ),
            [
              ['Final · Manager', ([name]) => name],
              ['Requests', ([, m]) => whole(m.length)],
              ['Days', ([, m]) => whole(sum(m, (r) => r.days))],
            ],
          ),
          section(
            'Requests',
            rows,
            [
              ...EMPLOYEE<LeaveApprovalRow>(),
              ['Leave Type', (r) => r.leaveTypeName],
              ['From', (r) => formatDate(r.dateFrom)],
              ['To', (r) => formatDate(r.dateTo)],
              ['Days', (r) => whole(r.days)],
              ['Manager', (r) => label(APPROVAL_STATUS_LABELS, r.managerStatus)],
              ['Final Status', (r) => label(LEAVE_STATUS_LABELS, r.status)],
              ['Requested', (r) => formatDateTime(r.requestedAt)],
              ['Waiting (days)', (r) => (pending(r) ? whole(r.daysWaiting) : '-')],
              ['Rejection Reason', (r) => text(r.rejectionReason)],
            ],
            [
              EMPLOYEE_GROUP,
              { header: 'Period', fields: ['From', 'To', 'Days'] },
              { header: 'Approval', fields: ['Final Status', 'Manager', 'Rejection Reason'] },
            ],
          ),
        ],
      };
    },
    emptyMessage: 'No leave was requested in the selected range.',
  }),
];
