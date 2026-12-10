import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { LeaveRequest } from '../api/hr.api';
import { leaveStatus, managerApproval } from './leave-status';
import { orDash } from './hr-table-cells';

/** Columns shared by Leave requests and Leave history. */
export function leaveRequestColumns(): VxColumnDef<LeaveRequest>[] {
  return [
    { id: 'employee', header: 'Employee', cell: ({ row }) => orDash(row.original.employeeName) },
    {
      // Leave group: type and request mode.
      id: 'type',
      header: 'Leave',
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Type', value: orDash(row.original.leaveTypeName), strong: true },
            { label: 'Mode', value: row.original.isEmergency ? 'Emergency' : 'Planned' },
          ]}
        />
      ),
    },
    {
      // Period group: first day, last day and day count.
      id: 'dates',
      header: 'Period',
      cell: ({ row }) => (
        <StackedCell
          className="min-w-32"
          lines={[
            { label: 'From', value: row.original.dateFrom.slice(0, 10), strong: true },
            { label: 'To', value: row.original.dateTo.slice(0, 10) },
            { label: 'Days', value: String(row.original.daysCount) },
          ]}
        />
      ),
    },
    {
      // Status group: overall status, then the manager step.
      id: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = leaveStatus(row.original.status);
        const step = managerApproval(
          row.original.managerApprovalStatus,
          Boolean(row.original.supervisorEmployeeId),
        );
        return (
          <StackedCell
            className="min-w-44"
            lines={[
              {
                label: 'Status',
                value: <StatusBadge tone={status.tone}>{status.label}</StatusBadge>,
              },
              {
                label: 'Manager',
                value: <StatusBadge tone={step.tone}>{step.label}</StatusBadge>,
              },
            ]}
          />
        );
      },
    },
  ];
}
