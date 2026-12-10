import { useState } from 'react';
import { FilterBar, ListPage, SummaryStrip } from '@/shared/layout';
import { useGetFleetDispatchOpsPerformanceQuery } from '../../api/fleet-transport.api';
import { fmtNumber } from '../../utils/fleet-format';
import { FleetPicker, FleetTableHeading } from '../fleet-shared';

const WINDOW_OPTIONS = [7, 14, 30, 60, 90, 180].map((value) => ({
  value: String(value),
  label: `${value} days`,
}));
const pct = (value: number | undefined) => `${fmtNumber(value ?? 0)}%`;

/** Dispatch performance for a window: coverage rates, trip, check-event and load counts. */
export function FleetDispatchOpsPerformancePage() {
  const [windowDays, setWindowDays] = useState('30');
  const query = useGetFleetDispatchOpsPerformanceQuery({ windowDays: Number(windowDays) || 30 });
  const data = query.data;

  return (
    <ListPage
      title="Dispatch ops performance"
      description="Route coverage, on-time completion, check-out coverage and load handling."
      back={{ to: '/fleet-transport/dispatch/board', label: 'Dispatch board' }}
      error={query.error}
      onRetry={query.refetch}
      aboveTable={
        <FilterBar>
          <FleetPicker
            label="Window"
            placeholder="Window days"
            className="w-40"
            value={windowDays}
            onChange={setWindowDays}
            options={WINDOW_OPTIONS}
          />
        </FilterBar>
      }
    >
      <section aria-busy={query.isLoading} className="space-y-3">
        <FleetTableHeading title="Summary" hint={`Window: ${data?.summary.windowDays ?? 0} days`} />
        <SummaryStrip
          items={[
            {
              label: 'Route assignment coverage',
              value: pct(data?.summary.routeAssignmentCoveragePct),
            },
            { label: 'On-time completion', value: pct(data?.summary.onTimeCompletionPct) },
            { label: 'Check-out coverage', value: pct(data?.summary.checkOutCoveragePct) },
            { label: 'Delayed updates', value: data?.summary.delayedUpdates ?? 0, tone: 'warning' },
            { label: 'Stopped updates', value: data?.summary.stoppedUpdates ?? 0, tone: 'warning' },
          ]}
        />
        <FleetTableHeading title="Trips" />
        <SummaryStrip
          items={[
            { label: 'Planned', value: data?.tripStats.plannedTrips ?? 0 },
            { label: 'In progress', value: data?.tripStats.inProgressTrips ?? 0 },
            { label: 'Completed', value: data?.tripStats.completedTrips ?? 0 },
            { label: 'Completed on time', value: data?.tripStats.onTimeCompletedTrips ?? 0 },
            { label: 'Planned with route', value: data?.tripStats.plannedTripsWithRoute ?? 0 },
          ]}
        />
        <FleetTableHeading title="Check events" />
        <SummaryStrip
          items={[
            { label: 'Check-ins', value: data?.checkEventStats.checkInEvents ?? 0 },
            { label: 'Check-outs', value: data?.checkEventStats.checkOutEvents ?? 0 },
            { label: 'Trips with check-in', value: data?.checkEventStats.tripsWithCheckIn ?? 0 },
            { label: 'Trips with check-out', value: data?.checkEventStats.tripsWithCheckOut ?? 0 },
          ]}
        />
        <FleetTableHeading title="Loads" />
        <SummaryStrip
          items={[
            { label: 'Assigned', value: data?.loadStats.assignedLoads ?? 0 },
            { label: 'Loaded', value: data?.loadStats.loadedLoads ?? 0 },
            { label: 'Unloaded', value: data?.loadStats.unloadedLoads ?? 0 },
            { label: 'Cancelled', value: data?.loadStats.cancelledLoads ?? 0 },
          ]}
        />
      </section>
    </ListPage>
  );
}
