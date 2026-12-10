import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { ListPage, StatusBadge } from '@/shared/layout';
import {
  useListFleetShiftRostersQuery,
  useUpdateFleetShiftRosterMutation,
  type FleetShiftRoster,
} from '../../api/fleet-transport.api';
import { useFleetAction } from '../../hooks/use-fleet-action';
import { rosterStatusLabel } from '../../utils/fleet-labels';

const getRowId = (row: FleetShiftRoster) => row.id;
const ROSTER_QUERY = { pageSize: 50 };
const STATUS_TONE = { 0: 'info', 1: 'success', 2: 'neutral' } as const;
const rosterSuccess = ({ status }: { status: number }) =>
  status === 1 ? 'Roster marked completed' : 'Roster cancelled';

/** Shift rosters (ERP list template): latest 50 as before; Edit, Mark Completed and Cancel. */
export function FleetShiftRostersPage() {
  const query = useListFleetShiftRostersQuery(ROSTER_QUERY);
  const [updateRoster, { isLoading: updating }] = useUpdateFleetShiftRosterMutation();
  const markStatus = useFleetAction(
    (arg: { id: string; status: number }) => updateRoster(arg),
    rosterSuccess,
    'Failed to update roster',
  );

  const columns = useMemo<VxColumnDef<FleetShiftRoster>[]>(
    () => [
      {
        id: 'employee',
        accessorKey: 'employeeName',
        header: 'Employee',
        enableHiding: false,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.employeeName, strong: true },
              { label: 'Role', value: row.original.roleType === 0 ? 'Driver' : 'Crew' },
              {
                label: 'Vehicle',
                value: row.original.vehiclePlateNumber ?? row.original.vehicleId,
              },
            ]}
          />
        ),
      },
      {
        id: 'shift',
        accessorKey: 'shiftStartAt',
        header: 'Shift',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-44"
            lines={[
              { label: 'Start', value: tableDateTime(row.original.shiftStartAt), strong: true },
              { label: 'End', value: tableDateTime(row.original.shiftEndAt) },
            ]}
          />
        ),
      },
      {
        id: 'status',
        accessorFn: (row) => rosterStatusLabel(row.status),
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge
            tone={STATUS_TONE[row.original.status as keyof typeof STATUS_TONE] ?? 'neutral'}
          >
            {rosterStatusLabel(row.original.status)}
          </StatusBadge>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => {
          const { id, status } = row.original;
          const planned = status === 0;
          return (
            <div className="flex gap-2">
              <Button asChild size="sm" variant="outline">
                <Link to={`/fleet-transport/rosters/edit/${id}`}>
                  {planned ? 'Edit' : 'View/Edit'}
                </Link>
              </Button>
              {planned ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={updating}
                    onClick={() => void markStatus({ id, status: 1 })}
                  >
                    Mark Completed
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={updating}
                    onClick={() => void markStatus({ id, status: 2 })}
                  >
                    Cancel
                  </Button>
                </>
              ) : null}
            </div>
          );
        },
      },
    ],
    [updating, markStatus],
  );

  return (
    <ListPage
      title="Shift rosters"
      description="Driver and crew shifts, planned, completed or cancelled."
      actions={
        <Button asChild>
          <Link to="/fleet-transport/rosters/new">Create roster</Link>
        </Button>
      }
    >
      <ClientDataTable
        label="Shift rosters"
        tableId="fleet-shift-rosters"
        columns={columns}
        getRowId={getRowId}
        rows={query.data?.data}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Shift rosters could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle="No roster records yet"
      />
    </ListPage>
  );
}
