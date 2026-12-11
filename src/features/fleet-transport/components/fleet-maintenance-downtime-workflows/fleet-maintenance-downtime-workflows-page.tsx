import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  ClientDataTable,
  StackedCell,
  tableDateTime,
  type VxColumnDef,
  RowActionsCell,
} from '@/shared/datatable';
import { ListPage } from '@/shared/layout';
import {
  useListFleetDowntimeRcaWorkflowsQuery,
  useReopenFleetDowntimeEventMutation,
  type FleetDowntimeWorkflowEvent,
} from '../../api/fleet-transport.api';
import { useFleetAction } from '../../hooks/use-fleet-action';
import { rcaLifecycleLabel } from '../../utils/fleet-labels';

const getRowId = (row: FleetDowntimeWorkflowEvent) => row.id;

/** Downtime RCA workflows (ERP list template): Edit Workflow and Reopen as before. */
export function FleetMaintenanceDowntimeWorkflowsPage() {
  const query = useListFleetDowntimeRcaWorkflowsQuery();
  const [reopenDowntime, { isLoading: reopening }] = useReopenFleetDowntimeEventMutation();
  const reopen = useFleetAction(
    (id: string) => reopenDowntime({ id }),
    'Downtime event reopened',
    'Failed to reopen downtime event',
  );

  const columns = useMemo<VxColumnDef<FleetDowntimeWorkflowEvent>[]>(
    () => [
      {
        id: 'event',
        accessorKey: 'reason',
        header: 'Event',
        enableHiding: false,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Reason', value: row.original.reason, strong: true },
              {
                label: 'Vehicle',
                value: row.original.vehiclePlateNumber ?? row.original.vehicleId,
              },
            ]}
          />
        ),
      },
      {
        id: 'period',
        accessorKey: 'startedAt',
        header: 'Period',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-44"
            lines={[
              { label: 'Started', value: tableDateTime(row.original.startedAt), strong: true },
              { label: 'Ended', value: tableDateTime(row.original.endedAt) },
            ]}
          />
        ),
      },
      {
        id: 'workflow',
        accessorFn: (row) => rcaLifecycleLabel(row.workflow.lifecycleStatus),
        header: 'Workflow',
        cell: ({ row }) => {
          const { workflow } = row.original;
          return (
            <StackedCell
              lines={[
                {
                  label: 'Lifecycle',
                  value: rcaLifecycleLabel(workflow.lifecycleStatus),
                  strong: true,
                },
                { label: 'Category', value: workflow.reasonCategory },
                { label: 'Escalation level', value: String(workflow.escalationLevel) },
              ]}
            />
          );
        },
      },
      {
        id: 'reopened',
        accessorFn: (row) => row.workflow.reopenedCount,
        header: 'Reopened',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-40"
            lines={[
              { label: 'Times', value: String(row.original.workflow.reopenedCount) },
              { label: 'Last', value: tableDateTime(row.original.workflow.lastReopenedAt) },
            ]}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <RowActionsCell
            label="Workflow actions"
            primary={
              <Button asChild size="sm" variant="outline">
                <Link
                  to={`/fleet-transport/maintenance/downtime/workflows/${row.original.id}/edit`}
                >
                  Edit Workflow
                </Link>
              </Button>
            }
            actions={[
              {
                label: 'Reopen',
                hidden: !row.original.endedAt,
                disabled: reopening,
                onSelect: () => void reopen(row.original.id),
              },
            ]}
          />
        ),
      },
    ],
    [reopening, reopen],
  );

  return (
    <ListPage
      title="Downtime RCA workflows"
      description="Root-cause work on downtime events: lifecycle, escalation and reopenings."
      back={{ to: '/fleet-transport/maintenance', label: 'Maintenance dashboard' }}
      actions={
        <Button asChild>
          <Link to="/fleet-transport/maintenance/downtime/new">Start Downtime</Link>
        </Button>
      }
    >
      <ClientDataTable
        label="Downtime RCA workflows"
        tableId="fleet-downtime-workflows"
        columns={columns}
        getRowId={getRowId}
        rows={query.data}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Downtime workflows could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle="No downtime workflows"
      />
    </ListPage>
  );
}
