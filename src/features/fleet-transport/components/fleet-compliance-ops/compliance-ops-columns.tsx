import { Button } from '@/components/ui/button';
import { StackedCell, tableDateTime, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type {
  FleetComplianceIncident,
  FleetPolicyAcknowledgment,
} from '../../api/fleet-transport.api';

const INCIDENT_TYPE: Record<number, string> = { 0: 'Violation', 1: 'Accident' };
const SEVERITY: Record<number, string> = { 0: 'Low', 1: 'Medium', 2: 'High', 3: 'Critical' };

interface IncidentActions {
  busy: boolean;
  onResolve: (id: string) => void;
  onReopen: (id: string) => void;
}

/** Incident columns with Resolve/Reopen, as on the old card list. */
export function incidentColumns(actions: IncidentActions): VxColumnDef<FleetComplianceIncident>[] {
  return [
    {
      id: 'incident',
      accessorKey: 'occurredAt',
      header: 'Incident',
      enableHiding: false,
      cell: ({ row }) => (
        <StackedCell
          className="min-w-44"
          lines={[
            {
              label: 'Type',
              value: INCIDENT_TYPE[row.original.incidentType] ?? 'Unknown',
              strong: true,
            },
            { label: 'Severity', value: SEVERITY[row.original.severity] ?? 'Unknown' },
            { label: 'At', value: tableDateTime(row.original.occurredAt) },
            { label: 'Location', value: row.original.locationLabel },
          ]}
        />
      ),
    },
    {
      id: 'details',
      header: 'Details',
      cell: ({ row }) => (
        <StackedCell
          className="min-w-56"
          lines={[
            { label: 'Description', value: row.original.description },
            { label: 'Action', value: row.original.actionTaken },
          ]}
        />
      ),
    },
    {
      id: 'case',
      accessorKey: 'caseStatus',
      header: 'Case',
      cell: ({ row }) => (
        <StatusBadge tone={row.original.caseStatus === 'resolved' ? 'success' : 'warning'}>
          {row.original.caseStatus === 'resolved' ? 'Resolved' : 'Open'}
        </StatusBadge>
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      enableHiding: false,
      cell: ({ row }) => {
        const resolved = row.original.caseStatus === 'resolved';
        return (
          <RowActionsCell
            label="Case actions"
            primary={
              resolved ? (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={actions.busy}
                  onClick={() => actions.onReopen(row.original.id)}
                >
                  Reopen
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={actions.busy}
                  onClick={() => actions.onResolve(row.original.id)}
                >
                  Mark resolved
                </Button>
              )
            }
          />
        );
      },
    },
  ];
}

export const ACK_COLUMNS: VxColumnDef<FleetPolicyAcknowledgment>[] = [
  {
    id: 'policy',
    accessorKey: 'policyCode',
    header: 'Policy',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Code', value: row.original.policyCode, strong: true },
          { label: 'Version', value: row.original.policyVersion },
        ]}
      />
    ),
  },
  {
    id: 'status',
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <StatusBadge tone={row.original.status === 0 ? 'success' : 'danger'}>
        {row.original.status === 0 ? 'Acknowledged' : 'Revoked'}
      </StatusBadge>
    ),
  },
  {
    id: 'by',
    accessorKey: 'acknowledgedAt',
    header: 'Acknowledged',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-44"
        lines={[
          {
            label: 'By',
            value:
              row.original.employeeName ??
              row.original.userName ??
              row.original.employeeId ??
              row.original.userId,
            strong: true,
          },
          { label: 'At', value: tableDateTime(row.original.acknowledgedAt) },
        ]}
      />
    ),
  },
  { id: 'note', header: 'Note', cell: ({ row }) => row.original.note ?? '-' },
];
