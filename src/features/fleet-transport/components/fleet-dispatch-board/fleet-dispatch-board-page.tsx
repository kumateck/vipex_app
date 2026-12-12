import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage, SectionTabs, SummaryStrip } from '@/shared/layout';
import type { FleetTrip } from '../../api/fleet-transport.api';
import { useFleetDispatchBoard, type DispatchWarning } from '../../hooks/use-fleet-dispatch-board';
import { ACTIVE_TRIP_COLUMNS, WARNING_COLUMNS } from './dispatch-board-columns';

const warningId = (row: DispatchWarning) => row.id;
const tripId = (row: FleetTrip) => row.id;

const LINKS = [
  ['/fleet-transport/dispatch/route-assignments', 'Route assignment'],
  ['/fleet-transport/dispatch/load-matching', 'Load matching'],
  ['/fleet-transport/dispatch/load-matching/audit', 'Load audit'],
  ['/fleet-transport/dispatch/check-in', 'Check-in'],
  ['/fleet-transport/dispatch/check-out', 'Check-out'],
  ['/fleet-transport/dispatch/live-status', 'Live status'],
  ['/fleet-transport/dispatch/ops-performance', 'Ops performance'],
] as const;

/** Dispatch board: trip counts, readiness, warning queue and active trips for a branch. */
export function FleetDispatchBoardPage() {
  const board = useFleetDispatchBoard();

  return (
    <ListPage
      title="Dispatch board"
      description="Planned and active trips, free vehicles and drivers, and trips that are not ready."
      error={board.error}
      onRetry={board.retry}
      actions={LINKS.map(([to, label]) => (
        <Button key={to} asChild size="sm" variant="outline">
          <Link to={to}>{label}</Link>
        </Button>
      ))}
      aboveTable={
        <div className="space-y-3">
          <FilterBar>
            <FilterSelect
              label="Branch"
              allLabel="All branches"
              value={board.branchId}
              onChange={board.setBranchId}
              options={board.branchOptions}
            />
          </FilterBar>
          <SummaryStrip
            items={[
              { label: 'Planned trips', value: board.board?.tripCounts.planned ?? 0 },
              { label: 'In-progress trips', value: board.board?.tripCounts.inProgress ?? 0 },
              { label: 'Open incidents', value: board.board?.openIncidents ?? 0 },
              { label: 'Available vehicles', value: board.availableVehicles },
              { label: 'Available drivers', value: board.availableDrivers },
              { label: 'Route assignment warnings', value: board.routeWarnings, tone: 'warning' },
              { label: 'Schedule warnings', value: board.scheduleWarnings, tone: 'warning' },
            ]}
          />
        </div>
      }
    >
      <SectionTabs
        label="Dispatch board sections"
        tabs={[
          {
            value: 'warning-queue',
            label: 'Warning queue',
            content: (
              <ClientDataTable
                label="Warning queue"
                tableId="fleet-dispatch-warnings"
                columns={WARNING_COLUMNS}
                getRowId={warningId}
                rows={board.loading ? undefined : board.warnings}
                loading={board.loading}
                emptyTitle="No immediate warnings for selected branch"
              />
            ),
          },
          {
            value: 'active-trips',
            label: 'Active trips',
            content: (
              <ClientDataTable
                label="Active trips"
                tableId="fleet-dispatch-active-trips"
                columns={ACTIVE_TRIP_COLUMNS}
                getRowId={tripId}
                rows={board.loading ? undefined : board.activeTrips}
                loading={board.loading}
                emptyTitle="No in-progress trips in selected branch"
              />
            ),
          },
        ]}
      />
    </ListPage>
  );
}
