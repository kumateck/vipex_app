import { StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { FleetComplianceDashboardAlert } from '../../api/fleet-transport.api';

export const COMPLIANCE_STATUS_OPTIONS = [
  { value: 'expired', label: 'Expired' },
  { value: 'due_7', label: 'Due in 7 days' },
  { value: 'due_30', label: 'Due in 30 days' },
  { value: 'due_60', label: 'Due in 60 days' },
] as const;

const statusLabel = (value: string) =>
  COMPLIANCE_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? 'All';

const subject = (row: FleetComplianceDashboardAlert) =>
  row.kind === 'vehicle'
    ? (row.plateNumber ?? row.vehicleId ?? '')
    : `${row.employeeNumber ?? ''} ${row.employeeName ?? ''}`.trim();

export const COMPLIANCE_ALERT_COLUMNS: VxColumnDef<FleetComplianceDashboardAlert>[] = [
  {
    id: 'alert',
    accessorFn: subject,
    header: 'Alert',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        lines={[
          {
            label: row.original.kind === 'vehicle' ? 'Vehicle' : 'Driver',
            value: subject(row.original),
            strong: true,
          },
          { label: 'Requirement', value: row.original.label },
          { label: 'Branch', value: row.original.branchName },
        ]}
      />
    ),
  },
  {
    id: 'status',
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <StatusBadge tone={row.original.severity === 'expired' ? 'danger' : 'warning'}>
        {statusLabel(row.original.status)}
      </StatusBadge>
    ),
  },
  {
    id: 'due',
    accessorKey: 'dueAt',
    header: 'Due',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-44"
        lines={[
          { label: 'At', value: tableDateTime(row.original.dueAt), strong: true },
          { label: 'Days', value: row.original.daysUntilDue },
          { label: 'Severity', value: row.original.severity },
        ]}
      />
    ),
  },
];
