import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ClientDataTable } from '@/shared/datatable';
import { FormSection } from '@/shared/layout';
import type { FleetTripEvent } from '../../api/fleet-transport.api';
import type { FleetTripDetailState } from '../../hooks/use-fleet-trip-detail';
import type { FleetTripRecordsState } from '../../hooks/use-fleet-trip-records';
import { EVENT_COLUMNS } from './trip-detail-columns';

const eventId = (row: FleetTripEvent) => row.id;

interface Props {
  events: FleetTripDetailState['events'];
  records: FleetTripRecordsState;
  inProgress: boolean;
}

/** Record check-in/out for an in-progress trip, then the event list. */
export const TripCheckEventsTab = memo(function TripCheckEventsTab({
  events,
  records,
  inProgress,
}: Props) {
  const { event, setEvent } = records;
  const set = (key: keyof typeof event) => (e: { target: { value: string } }) =>
    setEvent((current) => ({ ...current, [key]: e.target.value }));
  const disabled = !inProgress || records.savingEvent;

  return (
    <div className="space-y-layout">
      <FormSection
        title="Record check event"
        description="Only for in-progress trips."
        actions={
          <>
            <Button
              variant="outline"
              disabled={disabled}
              onClick={() => records.recordCheckEvent('checkIn')}
            >
              Record check-in
            </Button>
            <Button
              variant="outline"
              disabled={disabled}
              onClick={() => records.recordCheckEvent('checkOut')}
            >
              Record check-out
            </Button>
          </>
        }
      >
        <Input
          aria-label="Event odometer (km)"
          placeholder="Event odometer (km)"
          type="number"
          min={0}
          value={event.odometerKm}
          onChange={set('odometerKm')}
        />
        <Input
          aria-label="Location label"
          placeholder="Location label"
          value={event.locationLabel}
          onChange={set('locationLabel')}
        />
        <Input
          aria-label="Latitude"
          placeholder="Latitude"
          type="number"
          value={event.latitude}
          onChange={set('latitude')}
        />
        <Input
          aria-label="Longitude"
          placeholder="Longitude"
          type="number"
          value={event.longitude}
          onChange={set('longitude')}
        />
        <Textarea
          aria-label="Event note"
          placeholder="Event note (optional)"
          className="md:col-span-2"
          rows={2}
          value={event.note}
          onChange={set('note')}
        />
      </FormSection>
      <ClientDataTable
        label="Check events"
        tableId="fleet-trip-check-events"
        columns={EVENT_COLUMNS}
        getRowId={eventId}
        rows={events.data}
        loading={events.isLoading}
        error={events.error ? 'Check events could not be loaded.' : null}
        onRetry={events.refetch}
        emptyTitle="No check-in/check-out events yet"
      />
    </div>
  );
});
