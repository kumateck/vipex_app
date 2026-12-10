import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, FormSection, ListPage, SummaryStrip } from '@/shared/layout';
import {
  useFleetRouteAssignment,
  type RouteQueueTrip,
} from '../../hooks/use-fleet-route-assignment';
import { FleetPicker } from '../fleet-shared';
import { routeQueueColumns } from './route-assignment-columns';

const tripRowId = (row: RouteQueueTrip) => row.id;

/** Assign route plans to planned trips; shows missing routes and vehicle/driver conflicts. */
export function FleetDispatchRouteAssignmentPage() {
  const ra = useFleetRouteAssignment();
  const { pickTrip } = ra;
  const columns = useMemo(() => routeQueueColumns(pickTrip), [pickTrip]);

  return (
    <ListPage
      title="Route assignment"
      description="Planned trips with their route plan, schedule and conflicts."
      back={{ to: '/fleet-transport/dispatch/board', label: 'Dispatch board' }}
      error={ra.queue.error}
      onRetry={ra.queue.refetch}
      aboveTable={
        <div className="space-y-3">
          <FormSection
            title="Assign route"
            columns={2}
            actions={
              <>
                {ra.selectedTrip ? (
                  <Button asChild variant="outline">
                    <Link to={`/fleet-transport/trips/view/${ra.selectedTrip.id}`}>Open trip</Link>
                  </Button>
                ) : null}
                <Button onClick={ra.assign} disabled={ra.saving || !ra.tripId}>
                  Save assignment
                </Button>
              </>
            }
          >
            <FleetPicker
              label="Trip"
              placeholder="Select planned trip"
              className="w-full"
              value={ra.tripId}
              onChange={pickTrip}
              options={ra.tripOptions}
            />
            <FleetPicker
              label="Route plan"
              placeholder="Select route plan"
              className="w-full"
              value={ra.routePlanId}
              onChange={ra.setRoutePlanId}
              options={ra.routeOptions}
            />
          </FormSection>
          <SummaryStrip
            items={[
              { label: 'Missing route assignments', value: ra.missing, tone: 'warning' },
              { label: 'Conflict trips', value: ra.conflicts, tone: 'danger' },
            ]}
          />
        </div>
      }
    >
      <ClientDataTable
        label="Planned trips"
        tableId="fleet-route-assignment-queue"
        columns={columns}
        getRowId={tripRowId}
        rows={ra.queue.isLoading ? undefined : ra.trips}
        loading={ra.queue.isLoading}
        refreshing={ra.queue.isFetching && !ra.queue.isLoading}
        emptyTitle="No planned trips for selected branch"
        toolbar={
          <FilterBar>
            <FilterSelect
              label="Branch"
              allLabel="All branches"
              value={ra.branchId}
              onChange={ra.setBranchId}
              options={ra.branchOptions}
            />
          </FilterBar>
        }
      />
    </ListPage>
  );
}
