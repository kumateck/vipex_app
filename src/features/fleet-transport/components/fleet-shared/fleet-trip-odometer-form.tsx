import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { FormPage, FormSection } from '@/shared/layout';
import { useFleetTripOdometer, type TripOdometerStep } from '../../hooks/use-fleet-trip-odometer';

const COPY = {
  start: { title: 'Start trip', only: 'This process only runs for planned trips.' },
  close: { title: 'Close trip', only: 'This process only runs for in-progress trips.' },
} as const;

/** Start or close a trip: odometer reading and a note. */
export function FleetTripOdometerForm({ step }: { step: TripOdometerStep }) {
  const form = useFleetTripOdometer(step);
  const copy = COPY[step];
  const trip = form.trip.data;

  return (
    <FormPage
      title={`${copy.title}: ${trip?.tripNo ?? form.tripId}`}
      back={{ to: '/fleet-transport/trips', label: 'Trips' }}
      onSubmit={form.submit}
      error={form.trip.error}
      onRetry={form.trip.refetch}
      footerNote={trip && !form.allowed ? copy.only : undefined}
      footerActions={
        <>
          <Button type="button" variant="outline" onClick={form.cancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={form.saving || !form.allowed}>
            {copy.title}
          </Button>
        </>
      }
    >
      <FormSection title="Odometer">
        <Field>
          <FieldLabel htmlFor="trip-odometer">{form.word} odometer (km)</FieldLabel>
          <Input
            id="trip-odometer"
            type="number"
            min={0}
            value={form.odometer}
            onChange={(event) => form.setOdometer(event.target.value)}
          />
        </Field>
        <Field className="md:col-span-2">
          <FieldLabel htmlFor="trip-note">{form.word} note</FieldLabel>
          <Textarea
            id="trip-note"
            rows={3}
            value={form.note}
            onChange={(event) => form.setNote(event.target.value)}
          />
        </Field>
      </FormSection>
    </FormPage>
  );
}
