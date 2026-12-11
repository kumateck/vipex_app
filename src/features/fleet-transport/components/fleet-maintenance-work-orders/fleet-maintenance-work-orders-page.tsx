import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import { ListPage } from '@/shared/layout';
import {
  useListFleetMaintenanceWorkOrdersQuery,
  useUpdateFleetMaintenanceWorkOrderMutation,
  type FleetMaintenanceWorkOrder,
} from '../../api/fleet-transport.api';
import { useFleetAction } from '../../hooks/use-fleet-action';
import { workOrderStatusLabel } from '../../utils/fleet-labels';

const getRowId = (row: FleetMaintenanceWorkOrder) => row.id;
const inProgress = (id: string) => ({ id, body: { status: 1 } });
const completed = (id: string) => ({ id, body: { status: 2 } });

/** Work orders (ERP list template): same list, Mark In Progress and Mark Completed as before. */
export function FleetMaintenanceWorkOrdersPage() {
  const query = useListFleetMaintenanceWorkOrdersQuery();
  const [updateWorkOrder, { isLoading: updating }] = useUpdateFleetMaintenanceWorkOrderMutation();
  const markInProgress = useFleetAction(
    (id: string) => updateWorkOrder(inProgress(id)),
    'Work order set to in progress',
    'Failed to update work order',
  );
  const markCompleted = useFleetAction(
    (id: string) => updateWorkOrder(completed(id)),
    'Work order completed',
    'Failed to complete work order',
  );

  const columns = useMemo<VxColumnDef<FleetMaintenanceWorkOrder>[]>(
    () => [
      { accessorKey: 'workOrderNo', header: 'Work order no.', enableHiding: false },
      {
        id: 'job',
        accessorKey: 'title',
        header: 'Job',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Title', value: row.original.title, strong: true },
              {
                label: 'Vehicle',
                value: row.original.vehiclePlateNumber ?? row.original.vehicleId,
              },
            ]}
          />
        ),
      },
      {
        id: 'status',
        accessorFn: (row) => workOrderStatusLabel(row.status),
        header: 'Status',
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => {
          const { id, status } = row.original;
          return (
            <RowActionsCell
              label="Work order actions"
              primary={
                status === 0 ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={updating}
                    onClick={() => void markInProgress(id)}
                  >
                    Mark In Progress
                  </Button>
                ) : status === 1 ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={updating}
                    onClick={() => void markCompleted(id)}
                  >
                    Mark Completed
                  </Button>
                ) : null
              }
              actions={[
                {
                  label: 'Mark Completed',
                  hidden: status !== 0,
                  disabled: updating,
                  onSelect: () => void markCompleted(id),
                },
              ]}
            />
          );
        },
      },
    ],
    [updating, markInProgress, markCompleted],
  );

  return (
    <ListPage
      title="Work orders"
      description="Maintenance jobs on fleet vehicles."
      back={{ to: '/fleet-transport/maintenance', label: 'Maintenance dashboard' }}
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/fleet-transport/maintenance/work-orders/part-movements">
              Work Order Part Movements
            </Link>
          </Button>
          <Button asChild>
            <Link to="/fleet-transport/maintenance/work-orders/new">Create Work Order</Link>
          </Button>
        </>
      }
    >
      <ClientDataTable
        label="Work orders"
        tableId="fleet-work-orders"
        columns={columns}
        getRowId={getRowId}
        rows={query.data}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Work orders could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle="No work orders"
      />
    </ListPage>
  );
}
