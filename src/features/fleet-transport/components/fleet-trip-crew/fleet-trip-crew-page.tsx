import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FormPage, FormSection } from '@/shared/layout';
import { useFleetTripCrew } from '../../hooks/use-fleet-trip-crew';

/** Assign crew to a trip; the trip driver is shown but cannot be ticked. */
export function FleetTripCrewPage() {
  const form = useFleetTripCrew();
  const trip = form.trip.data;
  const tripTitle = trip ? `${trip.tripNo} (${trip.vehiclePlateNumber ?? trip.vehicleId})` : 'Trip';

  return (
    <FormPage
      title={`Assign crew: ${tripTitle}`}
      back={{ to: '/fleet-transport/trips', label: 'Trips' }}
      onSubmit={form.submit}
      error={form.trip.error}
      onRetry={form.trip.refetch}
      footerNote={
        !form.tripId ? 'Trip id is required.' : form.loading ? 'Loading trip...' : undefined
      }
      footerActions={
        <>
          <Button type="button" variant="outline" onClick={form.cancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={form.saving || !form.tripId}>
            Save crew
          </Button>
        </>
      }
    >
      <FormSection title="Crew" description="Active employees. The trip driver is excluded.">
        {form.employees.map((employee) => {
          const isDriver = employee.id === trip?.driverEmployeeId;
          return (
            <label
              key={employee.id}
              className="border-surface-border flex items-center justify-between gap-2 rounded-md border p-2"
            >
              <span className="text-sm">
                {employee.employeeNumber} - {employee.displayName}
                {isDriver ? ' (Driver)' : ''}
              </span>
              <Checkbox
                checked={isDriver ? false : form.selected.includes(employee.id)}
                disabled={isDriver}
                onCheckedChange={(value) => form.toggle(employee.id, value === true)}
              />
            </label>
          );
        })}
      </FormSection>
    </FormPage>
  );
}
