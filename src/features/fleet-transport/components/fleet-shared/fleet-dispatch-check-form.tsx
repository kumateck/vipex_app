import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { ClientDataTable } from '@/shared/datatable';
import { FormSection } from '@/shared/layout';
import type { FleetTripEvent } from '../../api/fleet-transport.api';
import {
  type FleetCheckEventMode,
  useFleetDispatchCheckEvent,
} from '../../hooks/use-fleet-dispatch-check-event';
import { EVENT_COLUMNS } from '../fleet-trip-detail/trip-detail-columns';
import { FleetFormShell } from './fleet-form-shell';

const eventId = (row: FleetTripEvent) => row.id;
const TITLES = { in: 'Check-In Operator', out: 'Check-Out Operator' } as const;
const BACK = { to: '/fleet-transport/dispatch/board', label: 'Back to dispatch board' };

/** Dispatch check-in or check-out form with the trip's recent events of that kind. */
export function FleetDispatchCheckForm({ mode }: { mode: FleetCheckEventMode }) {
  const state = useFleetDispatchCheckEvent(mode);
  const { verb, selectedTrip } = state;

  const recent = (
    <FormSection title={`Recent ${verb} events`} columns={1}>
      <ClientDataTable
        label={`Recent ${verb} events`}
        tableId={`fleet-dispatch-${verb}-events`}
        columns={EVENT_COLUMNS}
        getRowId={eventId}
        rows={state.events}
        loading={state.eventsLoading}
        error={state.eventsError}
        onRetry={() => void state.refetchEvents()}
        emptyTitle={state.tripId ? `No ${verb} events yet` : 'No trip selected'}
        emptyDescription={
          state.tripId
            ? `No ${verb} events recorded for this trip yet.`
            : `Select a trip to see ${verb} history.`
        }
      />
    </FormSection>
  );

  return (
    <FleetFormShell
      title={TITLES[mode]}
      back={BACK}
      submitLabel={`Record ${verb}`}
      saving={state.saving}
      onSubmit={state.onSubmit}
      submitDisabled={!state.tripId}
      actions={
        selectedTrip ? (
          <Button asChild variant="outline">
            <Link to={`/fleet-transport/trips/view/${selectedTrip.id}`}>Open trip detail</Link>
          </Button>
        ) : null
      }
      after={recent}
    >
      <Select value={state.branchId} onValueChange={state.setBranchId}>
        <SelectTrigger>
          <SelectValue placeholder="All branches" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={state.allBranches}>All branches</SelectItem>
          {state.branches.map((branch) => (
            <SelectItem key={branch.id} value={branch.id}>
              {branch.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={state.tripId} onValueChange={state.setTripId}>
        <SelectTrigger>
          <SelectValue placeholder="Select in-progress trip" />
        </SelectTrigger>
        <SelectContent>
          {state.visibleTrips.map((trip) => (
            <SelectItem key={trip.id} value={trip.id}>
              {trip.tripNo} - {trip.vehiclePlateNumber ?? trip.vehicleId}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <DateTimePicker
        value={state.occurredAt ? new Date(state.occurredAt) : undefined}
        onChange={(value) => state.setOccurredAt(value ? value.toISOString() : '')}
        placeholder="Occurred at"
      />
      <Input
        type="number"
        min={0}
        value={state.odometerKm}
        onChange={(event) => state.setOdometerKm(event.target.value)}
        placeholder="Odometer (km)"
      />
      <Input
        value={state.locationLabel}
        onChange={(event) => state.setLocationLabel(event.target.value)}
        placeholder="Location label"
      />
      <Input
        value={state.note}
        onChange={(event) => state.setNote(event.target.value)}
        placeholder="Note"
      />
    </FleetFormShell>
  );
}
