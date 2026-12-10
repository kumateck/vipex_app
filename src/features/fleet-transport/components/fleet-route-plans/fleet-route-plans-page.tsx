import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import { ListPage } from '@/shared/layout';
import { useListFleetRoutePlansQuery, type FleetRoutePlan } from '../../api/fleet-transport.api';

const getRowId = (row: FleetRoutePlan) => row.id;
// Sorted by name, as the old list was.
const BY_NAME = [{ id: 'name', desc: false }];
const orDash = (value: number | null) => (value === null ? null : String(value));

const COLUMNS: VxColumnDef<FleetRoutePlan>[] = [
  { accessorKey: 'name', header: 'Name', enableHiding: false },
  {
    id: 'route',
    accessorKey: 'originLabel',
    header: 'Route',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Origin', value: row.original.originLabel, strong: true },
          { label: 'Destination', value: row.original.destinationLabel, strong: true },
        ]}
      />
    ),
  },
  {
    id: 'estimate',
    accessorKey: 'distanceKm',
    header: 'Estimate',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-36"
        lines={[
          { label: 'Distance (km)', value: orDash(row.original.distanceKm) },
          { label: 'Duration (min)', value: orDash(row.original.estimatedDurationMin) },
        ]}
      />
    ),
  },
];

/** Route plans (ERP list template), sorted by name. */
export function FleetRoutePlansPage() {
  const query = useListFleetRoutePlansQuery();
  return (
    <ListPage
      title="Route plans"
      description="Planned routes with origin, destination, distance and duration."
      actions={
        <Button asChild>
          <Link to="/fleet-transport/routes/plans/new">Create route plan</Link>
        </Button>
      }
    >
      <ClientDataTable
        label="Route plans"
        tableId="fleet-route-plans"
        columns={COLUMNS}
        getRowId={getRowId}
        rows={query.data}
        initialSorting={BY_NAME}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Route plans could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle="No route plans yet"
      />
    </ListPage>
  );
}
