import { StackedCell, tableDate, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type {
  FleetDriverComplianceAlert,
  FleetDriverComplianceRecord,
} from '../../api/fleet-transport.api';
import { complianceTypeLabel } from '../../utils/fleet-labels';

export const ALERT_COLUMNS: VxColumnDef<FleetDriverComplianceAlert>[] = [
  {
    id: 'driver',
    accessorKey: 'employeeName',
    header: 'Driver',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Name', value: row.original.employeeName, strong: true },
          { label: 'Staff no.', value: row.original.employeeNumber },
        ]}
      />
    ),
  },
  { id: 'label', accessorKey: 'label', header: 'Requirement' },
  {
    id: 'due',
    accessorKey: 'dueAt',
    header: 'Due',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Date', value: tableDate(row.original.dueAt) },
          {
            label: 'Status',
            value:
              row.original.severity === 'expired' ? (
                <StatusBadge tone="danger">Expired</StatusBadge>
              ) : (
                <StatusBadge tone="warning">Due in {row.original.daysUntilDue} day(s)</StatusBadge>
              ),
          },
        ]}
      />
    ),
  },
];

export const RECORD_COLUMNS: VxColumnDef<FleetDriverComplianceRecord>[] = [
  {
    id: 'type',
    accessorFn: (row) => complianceTypeLabel(row.complianceType),
    header: 'Type',
    enableHiding: false,
  },
  {
    id: 'document',
    accessorKey: 'documentNumber',
    header: 'Document',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Number', value: row.original.documentNumber, strong: true },
          { label: 'Issuer', value: row.original.issuer },
        ]}
      />
    ),
  },
  {
    id: 'validity',
    accessorKey: 'expiresAt',
    header: 'Validity',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-44"
        lines={[
          { label: 'Issued', value: tableDateTime(row.original.issuedAt) },
          { label: 'Expires', value: tableDateTime(row.original.expiresAt), strong: true },
        ]}
      />
    ),
  },
  { id: 'note', header: 'Note', cell: ({ row }) => row.original.note ?? '-' },
];
